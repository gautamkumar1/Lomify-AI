"""Azure OpenAI chat completion service. Uses official SDK, env config, timeout, retry, structured errors.
Do not call from controllers; use via orchestration/domain layer. No streaming, no embeddings."""
import asyncio
import time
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
_DEFAULT_TIMEOUT_SEC = 60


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
        self._api_version = api_version or settings.azure_openai_api_version
        self._timeout = timeout_seconds
        self._client: AsyncAzureOpenAI | None = None

    def _get_client(self) -> AsyncAzureOpenAI:
        if self._client is None:
            self._client = AsyncAzureOpenAI(
                azure_endpoint=self._endpoint,
                api_key=self._api_key,
                api_version=self._api_version,
                timeout=float(self._timeout),
            )
        return self._client

    async def generate_chat_completion(self, messages: list[ChatMessage]) -> ChatResult:
        """Run chat completion; capture completion text, usage, model, latency. Timeout and 2 retries."""
        if not messages:
            raise AzureOpenAIServiceError("messages cannot be empty", code="invalid_input")
        body = _map_request_messages(messages)
        last_err: Exception | None = None
        for attempt in range(_MAX_RETRIES + 1):
            start = time.perf_counter()
            try:
                response = await asyncio.wait_for(
                    self._get_client().chat.completions.create(
                        model=self._deployment,
                        messages=body,
                    ),
                    timeout=float(self._timeout),
                )
                latency_ms = int((time.perf_counter() - start) * 1000)
                choice = response.choices[0] if response.choices else None
                if not choice or not choice.message:
                    raise AzureOpenAIServiceError("Empty completion response", code="empty_response")
                usage = response.usage
                return ChatResult(
                    completion_text=choice.message.content or "",
                    usage=TokenUsage(
                        prompt_tokens=usage.prompt_tokens if usage else 0,
                        completion_tokens=usage.completion_tokens if usage else 0,
                        total_tokens=usage.total_tokens if usage else 0,
                    ),
                    model=response.model or self._deployment,
                    latency_ms=latency_ms,
                )
            except asyncio.TimeoutError:
                last_err = AzureOpenAITimeoutError("Request timed out")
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
            except Exception as e:
                last_err = _map_error(e)
                if attempt < _MAX_RETRIES:
                    await asyncio.sleep(1.0 * (attempt + 1))
                    continue
                raise last_err
        raise last_err or AzureOpenAIServiceError("Unknown error", code="unknown")
