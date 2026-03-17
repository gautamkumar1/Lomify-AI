"""Azure OpenAI chat completion service. Uses official SDK, env config, timeout, retry, structured errors.
Do not call from controllers; use via orchestration/domain layer. No streaming, no embeddings."""
import asyncio
import logging
import time
from collections.abc import AsyncIterator, Awaitable
from dataclasses import dataclass
from typing import Callable

from openai import AsyncAzureOpenAI
from openai import APIError, APIConnectionError, APITimeoutError, RateLimitError, AuthenticationError

from app.core.config import get_settings
from app.llm.schemas import ChatMessage, ChatResult, TokenUsage
from app.llm.errors import (
    AzureOpenAIError,
    AzureOpenAITimeoutError,
    AzureOpenAIRateLimitError,
    AzureOpenAIAuthError,
    AzureOpenAIServiceError,
)

# Retry: 2 retries = 3 attempts total
_MAX_RETRIES = 2
_DEFAULT_TIMEOUT_SEC = 30

logger = logging.getLogger(__name__)


def _map_request_messages(messages: list[ChatMessage]) -> list[dict[str, str]]:
    return [{"role": m.role, "content": m.content} for m in messages]


def _map_error(err: Exception) -> AzureOpenAIError:
    """Map OpenAI SDK / API errors to structured service errors."""
    if isinstance(err, APITimeoutError):
        return AzureOpenAITimeoutError(str(err))
    if isinstance(err, RateLimitError):
        return AzureOpenAIRateLimitError(str(err))
    if isinstance(err, AuthenticationError):
        return AzureOpenAIAuthError(str(err))
    if isinstance(err, APIConnectionError):
        return AzureOpenAIServiceError(str(err), code="connection_error")
    if isinstance(err, APIError):
        return AzureOpenAIServiceError(str(err), code=getattr(err, "code", "api_error"))
    if isinstance(err, AzureOpenAIError):
        return err
    return AzureOpenAIServiceError(str(err), code="unknown")


@dataclass
class StreamChunk:
    """Single streamed chunk from Azure OpenAI."""

    delta: str
    usage: TokenUsage | None = None
    model: str | None = None
    is_final: bool = False


_client_singleton: AsyncAzureOpenAI | None = None


class AzureOpenAIService:
    """Dedicated Azure OpenAI chat completion service. Read config from env; no streaming, no embeddings."""

    def __init__(
        self,
        *,
        endpoint: str | None = None,
        api_key: str | None = None,
        deployment: str | None = None,
        api_version: str | None = None,
        timeout_seconds: int = _DEFAULT_TIMEOUT_SEC,
    ) -> None:
        settings = get_settings()
        self._endpoint = (endpoint or settings.azure_openai_endpoint).rstrip("/")
        self._api_key = api_key or settings.azure_openai_api_key
        self._deployment = deployment or settings.azure_openai_deployment
        # Separate deployment for embeddings; falls back to chat deployment if not set.
        self._embedding_deployment = settings.azure_openai_embedding_deployment or self._deployment
        self._api_version = api_version or settings.azure_openai_api_version
        self._timeout = timeout_seconds
        self._max_tokens = settings.azure_openai_max_tokens

    def _get_client(self) -> AsyncAzureOpenAI:
        global _client_singleton
        if _client_singleton is None:
            _client_singleton = AsyncAzureOpenAI(
                azure_endpoint=self._endpoint,
                api_key=self._api_key,
                api_version=self._api_version,
                timeout=float(self._timeout),
            )
        return _client_singleton

    async def generate_chat_completion(self, messages: list[ChatMessage]) -> ChatResult:
        """Run chat completion; capture completion text, usage, model, latency. Timeout and 2 retries."""
        if not messages:
            raise AzureOpenAIServiceError("messages cannot be empty", code="invalid_input")
        body = _map_request_messages(messages)
        prompt_chars = sum(len(m["content"] or "") for m in body)
        last_err: Exception | None = None
        for attempt in range(_MAX_RETRIES + 1):
            start = time.perf_counter()
            try:
                response = await asyncio.wait_for(
                    self._get_client().chat.completions.create(
                        model=self._deployment,
                        messages=body,
                        max_completion_tokens=self._max_tokens,
                    ),
                    timeout=float(self._timeout),
                )
                latency_ms = int((time.perf_counter() - start) * 1000)
                choice = response.choices[0] if response.choices else None
                if not choice or not choice.message:
                    raise AzureOpenAIServiceError("Empty completion response", code="empty_response")
                usage = response.usage
                result = ChatResult(
                    completion_text=choice.message.content or "",
                    usage=TokenUsage(
                        prompt_tokens=usage.prompt_tokens if usage else 0,
                        completion_tokens=usage.completion_tokens if usage else 0,
                        total_tokens=usage.total_tokens if usage else 0,
                    ),
                    model=response.model or self._deployment,
                    latency_ms=latency_ms,
                )
                try:
                    logger.info(
                        "AzureOpenAI chat completion",
                        extra={
                            "deployment": self._deployment,
                            "latency_ms": latency_ms,
                            "prompt_tokens": result.usage.prompt_tokens,
                            "completion_tokens": result.usage.completion_tokens,
                            "total_tokens": result.usage.total_tokens,
                            "prompt_chars": prompt_chars,
                            "metric_type": "azure_openai_latency",
                        },
                    )
                except Exception:
                    # Logging must not break the happy path.
                    pass
                return result
            except asyncio.TimeoutError:
                last_err = AzureOpenAITimeoutError("Request timed out")
                if attempt < _MAX_RETRIES:
                    await asyncio.sleep(1.0 * (attempt + 1))
                    continue
                raise last_err
            except (RateLimitError, APIConnectionError, APITimeoutError) as e:
                last_err = _map_error(e)
                try:
                    logger.warning(
                        "AzureOpenAI transient error (retryable)",
                        extra={
                            "deployment": self._deployment,
                            "attempt": attempt,
                            "error_type": type(e).__name__,
                            "metric_type": "azure_openai_throttling",
                        },
                    )
                except Exception:
                    pass
                if attempt < _MAX_RETRIES:
                    await asyncio.sleep(1.0 * (attempt + 1))
                    continue
                raise last_err
            except (AuthenticationError, APIError) as e:
                last_err = _map_error(e)
                try:
                    logger.error(
                        "AzureOpenAI non-retryable API error",
                        extra={
                            "deployment": self._deployment,
                            "error_type": type(e).__name__,
                            "metric_type": "azure_openai_error",
                        },
                    )
                except Exception:
                    pass
                raise last_err
            except Exception as e:
                last_err = _map_error(e)
                try:
                    logger.warning(
                        "AzureOpenAI unknown error",
                        extra={
                            "deployment": self._deployment,
                            "error_type": type(e).__name__,
                            "metric_type": "azure_openai_error",
                        },
                    )
                except Exception:
                    pass
                if attempt < _MAX_RETRIES:
                    await asyncio.sleep(1.0 * (attempt + 1))
                    continue
                raise last_err
        raise last_err or AzureOpenAIServiceError("Unknown error", code="unknown")

    async def stream_chat_completion(
        self, messages: list[ChatMessage]
    ) -> AsyncIterator[StreamChunk]:
        """Stream chat completion tokens as they arrive.

        This does not implement retries; callers should handle any errors by
        surfacing them to clients and allowing the request/transaction to fail.
        """
        if not messages:
            raise AzureOpenAIServiceError("messages cannot be empty", code="invalid_input")

        body = _map_request_messages(messages)

        try:
            stream = await self._get_client().chat.completions.create(
                model=self._deployment,
                messages=body,
                stream=True,
                max_completion_tokens=self._max_tokens,
            )
        except Exception as e:  # pragma: no cover - network/config errors
            raise _map_error(e)

        async for event in stream:
            try:
                choice = event.choices[0] if getattr(event, "choices", None) else None
                delta_text = ""
                if choice is not None and getattr(choice, "delta", None) is not None:
                    # New SDK exposes content on choice.delta.content
                    delta_text = choice.delta.content or ""

                raw_usage = getattr(event, "usage", None)
                usage: TokenUsage | None = None
                is_final = False
                if raw_usage is not None:
                    usage = TokenUsage(
                        prompt_tokens=getattr(raw_usage, "prompt_tokens", 0) or 0,
                        completion_tokens=getattr(raw_usage, "completion_tokens", 0) or 0,
                        total_tokens=getattr(raw_usage, "total_tokens", 0) or 0,
                    )
                    is_final = True

                model = getattr(event, "model", None) or self._deployment

                # Yield even if delta_text is empty so that callers can observe final usage.
                yield StreamChunk(
                    delta=delta_text,
                    usage=usage,
                    model=model,
                    is_final=is_final,
                )
            except Exception as e:  # pragma: no cover - defensive, mapped to service error
                raise _map_error(e)

    async def stream_chat_completion_with_callback(
        self,
        messages: list[ChatMessage],
        on_token_callback: Callable[[str], Awaitable[None]] | Callable[[str], None],
    ) -> ChatResult:
        """Stream chat completion using Azure streaming mode and emit tokens via callback.

        - Uses streaming mode.
        - Invokes on_token_callback for each non-empty token delta.
        - Captures full response text, token usage, model, and latency.
        - Applies timeout and retry *only before* the stream starts.
        - Uses structured error mapping.
        """
        if not messages:
            raise AzureOpenAIServiceError("messages cannot be empty", code="invalid_input")

        body = _map_request_messages(messages)
        last_err: Exception | None = None

        # Retry only when establishing the stream, not after tokens start flowing.
        for attempt in range(_MAX_RETRIES + 1):
            start = time.perf_counter()
            try:
                stream = await asyncio.wait_for(
                    self._get_client().chat.completions.create(
                        model=self._deployment,
                        messages=body,
                        stream=True,
                        max_completion_tokens=self._max_tokens,
                    ),
                    timeout=float(self._timeout),
                )
                # Successfully acquired stream; break out of retry loop.
                break
            except asyncio.TimeoutError:
                last_err = AzureOpenAITimeoutError("Request timed out before stream started")
                if attempt < _MAX_RETRIES:
                    await asyncio.sleep(1.0 * (attempt + 1))
                    continue
                raise last_err
            except (RateLimitError, APIConnectionError, APITimeoutError) as e:
                last_err = _map_error(e)
                if attempt < _MAX_RETRIES:
                    await asyncio.sleep(1.0 * (attempt + 1))
                    continue
                raise last_err
            except (AuthenticationError, APIError) as e:
                last_err = _map_error(e)
                raise last_err
            except Exception as e:  # pragma: no cover
                last_err = _map_error(e)
                if attempt < _MAX_RETRIES:
                    await asyncio.sleep(1.0 * (attempt + 1))
                    continue
                raise last_err
        else:
            # Should not reach here, but keep for completeness.
            raise last_err or AzureOpenAIServiceError("Unknown error", code="unknown")

        full_text_parts: list[str] = []
        final_usage: TokenUsage | None = None
        final_model: str | None = None

        async for event in stream:
            try:
                choice = event.choices[0] if getattr(event, "choices", None) else None
                delta_text = ""
                if choice is not None and getattr(choice, "delta", None) is not None:
                    delta_text = choice.delta.content or ""

                if delta_text:
                    # Call the callback with the new token.
                    result = on_token_callback(delta_text)
                    if asyncio.iscoroutine(result):
                        await result  # type: ignore[func-returns-value]
                    full_text_parts.append(delta_text)

                raw_usage = getattr(event, "usage", None)
                if raw_usage is not None:
                    final_usage = TokenUsage(
                        prompt_tokens=getattr(raw_usage, "prompt_tokens", 0) or 0,
                        completion_tokens=getattr(raw_usage, "completion_tokens", 0) or 0,
                        total_tokens=getattr(raw_usage, "total_tokens", 0) or 0,
                    )

                if getattr(event, "model", None) is not None:
                    final_model = event.model
            except Exception as e:  # pragma: no cover
                raise _map_error(e)

        latency_ms = int((time.perf_counter() - start) * 1000)
        completion_text = "".join(full_text_parts)

        if final_usage is None:
            final_usage = TokenUsage(prompt_tokens=0, completion_tokens=0, total_tokens=0)

        return ChatResult(
            completion_text=completion_text,
            usage=final_usage,
            model=final_model or self._deployment,
            latency_ms=latency_ms,
        )

    async def generate_embedding(self, text: str) -> list[float]:
        """Generate an embedding vector for the given text.

        - Uses Azure embeddings deployment from env.
        - Captures latency.
        - Applies timeout and retry (same pattern as chat completion).
        - Returns numeric vector (list[float]).
        """
        if not text:
            raise AzureOpenAIServiceError("text cannot be empty", code="invalid_input")

        body = text
        last_err: Exception | None = None
        for attempt in range(_MAX_RETRIES + 1):
            start = time.perf_counter()
            try:
                response = await asyncio.wait_for(
                    self._get_client().embeddings.create(
                        model=self._embedding_deployment,
                        input=body,
                    ),
                    timeout=float(self._timeout),
                )
                _latency_ms = int((time.perf_counter() - start) * 1000)
                if not response.data or not response.data[0].embedding:
                    raise AzureOpenAIServiceError("Empty embedding response", code="empty_response")
                # Return numeric vector array
                return list(response.data[0].embedding)
            except asyncio.TimeoutError:
                last_err = AzureOpenAITimeoutError("Embedding request timed out")
                if attempt < _MAX_RETRIES:
                    await asyncio.sleep(1.0 * (attempt + 1))
                    continue
                raise last_err
            except (RateLimitError, APIConnectionError, APITimeoutError) as e:
                last_err = _map_error(e)
                if attempt < _MAX_RETRIES:
                    await asyncio.sleep(1.0 * (attempt + 1))
                    continue
                raise last_err
            except (AuthenticationError, APIError) as e:
                last_err = _map_error(e)
                raise last_err
            except Exception as e:  # pragma: no cover
                last_err = _map_error(e)
                if attempt < _MAX_RETRIES:
                    await asyncio.sleep(1.0 * (attempt + 1))
                    continue
                raise last_err
        raise last_err or AzureOpenAIServiceError("Unknown error", code="unknown")

    async def generate_embeddings_batch(self, texts: list[str]) -> list[list[float]]:
        """Generate embedding vectors for multiple texts in one API call (batch).

        - Same timeout/retry/error mapping as generate_embedding.
        - Returns list of vectors in same order as input. Fails entirely on API error.
        """
        if not texts:
            return []
        if any(not t for t in texts):
            raise AzureOpenAIServiceError("batch texts cannot contain empty strings", code="invalid_input")

        last_err: Exception | None = None
        for attempt in range(_MAX_RETRIES + 1):
            start = time.perf_counter()
            try:
                response = await asyncio.wait_for(
                    self._get_client().embeddings.create(
                        model=self._embedding_deployment,
                        input=texts,
                    ),
                    timeout=float(self._timeout),
                )
                if not response.data or len(response.data) != len(texts):
                    raise AzureOpenAIServiceError(
                        "Embedding batch response length mismatch",
                        code="empty_response",
                    )
                return [list(item.embedding) for item in response.data]
            except asyncio.TimeoutError:
                last_err = AzureOpenAITimeoutError("Embedding batch request timed out")
                if attempt < _MAX_RETRIES:
                    await asyncio.sleep(1.0 * (attempt + 1))
                    continue
                raise last_err
            except (RateLimitError, APIConnectionError, APITimeoutError) as e:
                last_err = _map_error(e)
                if attempt < _MAX_RETRIES:
                    await asyncio.sleep(1.0 * (attempt + 1))
                    continue
                raise last_err
            except (AuthenticationError, APIError) as e:
                last_err = _map_error(e)
                raise last_err
            except Exception as e:  # pragma: no cover
                last_err = _map_error(e)
                if attempt < _MAX_RETRIES:
                    await asyncio.sleep(1.0 * (attempt + 1))
                    continue
                raise last_err
        raise last_err or AzureOpenAIServiceError("Unknown error", code="unknown")
