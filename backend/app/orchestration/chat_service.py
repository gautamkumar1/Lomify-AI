"""ChatService: orchestrates conversations and messages with Azure OpenAI.

Responsibilities:
- Accept user_id, tenant_id, optional conversation_id, and a user message
- Create conversation when needed
- Load existing messages ordered by created_at or from Redis short-term memory
- Optionally augment with retrieved context chunks (RAG)
- Format into Azure OpenAI ChatMessage list
- Call AzureOpenAIService (streaming or non-streaming)
- Persist user + assistant messages with usage and latency
- Maintain a Redis short-term memory window per conversation

This module does not:
- Implement long-term memory beyond short Redis window
- Implement embeddings itself (uses AzureOpenAIService)
- Expose controllers (should be used by higher orchestration/router layers)
"""
from __future__ import annotations

from collections.abc import AsyncIterator, Callable, Coroutine
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import List, Any
import logging
import time
from uuid import UUID
from zoneinfo import ZoneInfo

from sqlalchemy import Select, select
from sqlalchemy.ext.asyncio import AsyncSession
from app.infrastructure.cache.memory_service import MemoryService, MemoryConfig
from app.infrastructure.database.context import set_request_tenant_id
from app.infrastructure.database.models.branch_model import BranchModel
from app.infrastructure.database.models.conversation_model import ConversationModel
from app.infrastructure.database.models.message_model import MessageModel
from app.infrastructure.database.models.tenant_model import TenantModel
from app.llm.azure_openai_service import AzureOpenAIService, StreamChunk
from app.llm.schemas import ChatMessage, TokenUsage
from app.orchestration.retrieval_service import RetrievedChunk, RetrievalService
from app.core.config import get_settings
from app.infrastructure.brave_search_service import BraveSearchService


logger = logging.getLogger(__name__)


@dataclass
class ChatServiceResult:
    conversation_id: UUID
    assistant_message: str
    usage: TokenUsage


class ChatService:
    """Chat service that persists conversations/messages and calls AzureOpenAIService."""

    def __init__(
        self,
        session: AsyncSession,
        llm_service: AzureOpenAIService | None = None,
    ) -> None:
        self._session = session
        settings = get_settings()
        # Backwards compatible: allow injecting a single LLM service for tests.
        # In production we prefer routing between fast/heavy deployments.
        self._llm = llm_service or AzureOpenAIService(deployment=settings.azure_openai_deployment)
        self._llm_fast: AzureOpenAIService | None = (
            AzureOpenAIService(deployment=settings.azure_openai_fast_deployment)
            if settings.azure_openai_fast_deployment
            else None
        )
        self._llm_heavy: AzureOpenAIService | None = (
            AzureOpenAIService(deployment=settings.azure_openai_heavy_deployment)
            if settings.azure_openai_heavy_deployment
            else None
        )
        # Redis-backed short-term memory; if Redis is not available/initialized,
        # construction of MemoryService will raise and should be handled at app level.
        self._memory = MemoryService(config=MemoryConfig())
        # Maximum approximate context tokens for LLM input. This is an approximate
        # budgeting mechanism, not an exact tokenizer.
        self._max_context_tokens: int = settings.chat_max_context_tokens
        # RAG configuration: optional retrieval of document chunks.
        self._rag_enabled: bool = True
        self._rag_top_k: int = 5
        # Separate budget for injected RAG context (approximate tokens).
        self._rag_max_tokens: int = 2048
        self._brave = BraveSearchService(
            api_key=settings.brave_search_api_key,
            result_count=settings.brave_search_result_count,
            fetch_pages_count=settings.brave_search_fetch_pages_count,
            page_content_max_chars=settings.brave_search_page_content_max_chars,
        )
        self._chat_tz = self._resolve_chat_timezone(settings.chat_timezone)

    @staticmethod
    def _resolve_chat_timezone(name: str) -> ZoneInfo:
        try:
            key = (name or "UTC").strip() or "UTC"
            return ZoneInfo(key)
        except Exception:
            logger.warning("Invalid CHAT_TIMEZONE %r, using UTC", name)
            return ZoneInfo("UTC")

    def _clock_context_string(self) -> str:
        """Human-readable clock for search rewrite and prompts (uses configured timezone)."""
        now = datetime.now(self._chat_tz)
        today = now.date()
        yesterday = today - timedelta(days=1)
        return (
            f"Today (local): {today.isoformat()} ({now.strftime('%A')})\n"
            f"Yesterday (local): {yesterday.isoformat()}\n"
            f"Timezone: {self._chat_tz}\n"
            f"Now: {now.isoformat(timespec='seconds')}"
        )

    def _datetime_context_message(self) -> ChatMessage:
        """Inject server wall-clock so the model can resolve 'today' / 'yesterday' consistently."""
        body = self._clock_context_string()
        content = (
            "Current time context — use this to interpret 'today', 'yesterday', 'now', 'latest', "
            "and to judge whether web search results describe the same period:\n"
            f"{body}\n"
            "Resolve relative dates in user questions using the local dates above."
        )
        return ChatMessage(role="system", content=content)

    def _select_llm(self, *, use_rag: bool, query: str) -> tuple[AzureOpenAIService, str]:
        """
        Choose which Azure OpenAI deployment to use.

        Goal: optimize time-to-first-token (TTFT) by defaulting to a fast deployment,
        while allowing a heavier deployment for RAG/complex queries.
        """
        # If deployments not configured, fall back to the single service.
        if self._llm_fast is None and self._llm_heavy is None:
            return self._llm, "default"

        # Prefer heavy model when RAG is used (often benefits from deeper reasoning).
        if use_rag and self._llm_heavy is not None:
            return self._llm_heavy, "heavy"

        # Otherwise use fast model if available.
        if self._llm_fast is not None:
            return self._llm_fast, "fast"

        # Fallback.
        return self._llm, "default"

    def _behavior_system_message(
        self,
        *,
        web_search: bool = False,
        branch_system_prompt: str | None = None,
    ) -> ChatMessage:
        """Return a system message with conversation and length behavior rules."""
        content = (
            "You are Lomex AI Operator, an enterprise assistant for documents, infrastructure, and compliance. "
            "Be concise and accurate. Use prior messages only as needed context; do not restate them."
        )
        if branch_system_prompt and branch_system_prompt.strip():
            content = f"{branch_system_prompt}\n\n{content}"
        if web_search:
            content += (
                "\n\nYou have been provided with live web search results including actual page content "
                "injected as context above. Use this content to answer questions about current events, "
                "weather, sports scores, financial data, fund dividends, prices, and any real-time information. "
                "Extract specific numbers, dates, and facts from the provided content. "
                "Cite sources by their [number] when referencing specific data. "
                "IMPORTANT: Never say you cannot access the internet or perform web searches — "
                "you have already been given the search results, use them.\n\n"
                "If a source clearly refers to a different year or date than the user's question "
                "(per the time context), treat it as a different event or stale content: say that explicitly "
                "instead of mixing old results with 'today' or 'yesterday'. "
                "Do not substitute memorized facts from training when the user asked about a specific period."
            )
        return ChatMessage(role="system", content=content)

    async def _get_branch_system_prompt(self, *, tenant_id: UUID) -> str | None:
        tenant = await self._session.get(TenantModel, tenant_id)
        if tenant is None or tenant.branch_id is None:
            return None
        branch = await self._session.get(BranchModel, tenant.branch_id)
        if branch is None:
            return None
        return branch.system_prompt

    def _language_system_message(self, response_language: str | None) -> ChatMessage | None:
        """Return a system message instructing the model to respond in the given language, or None."""
        if response_language == "sv":
            return ChatMessage(
                role="system",
                content="You must respond only in Swedish (svenska). All your answers must be written in Swedish.",
            )
        return None

    def _extract_cited_sources(self, text: str, sources: list[str]) -> list[str]:
        """Return only those source filenames that appear referenced in the response text.

        Checks three signal levels per source:
        1. Bracket citation format: [filename, Page N] or [filename]
        2. Plain filename mention anywhere in text (e.g. "See Azure-Kubernetes-Service.pdf")
        3. Stem match (filename without extension) for cases where the LLM drops the extension

        This is intentionally broad so we don't miss legitimate document responses where
        the LLM paraphrases rather than bracket-cites.
        """
        if not text or not sources:
            return []
        cited: list[str] = []
        for source in sources:
            if f"[{source}" in text or source in text:
                cited.append(source)
                continue
            stem = source.rsplit(".", 1)[0] if "." in source else source
            if stem and stem in text:
                cited.append(source)
        return cited

    def _is_simple_query(self, query: str) -> bool:
        """Heuristic: skip RAG for short, general queries to reduce latency."""
        text = (query or "").strip()
        if not text:
            return True
        lower = text.lower()
        doc_keywords = (
            "document",
            "documents",
            "policy",
            "contract",
            "agreement",
            "file",
            "pdf",
            "uploaded",
            "upload",
        )
        if any(k in lower for k in doc_keywords):
            return False
        word_count = len(text.split())
        return len(text) <= 80 and word_count <= 12

    async def _should_use_rag(self, *, tenant_id: UUID, query: str) -> bool:
        if not self._rag_enabled:
            return False
        if not query or not query.strip():
            return False
        # if self._is_simple_query(query):
        #     return False
        return True

    async def send_message(
        self,
        *,
        user_id: UUID,
        tenant_id: UUID,
        message: str,
        conversation_id: UUID | None = None,
        response_language: str | None = None,
        web_search: bool = False,
    ) -> ChatServiceResult:
        """Send a user message, get assistant reply, and persist both messages.

        Transaction handling:
        - Uses the injected session as-is (no nested begin()). RLS app.tenant_id
          must be set by the caller before invoking this method.
        - Does not commit; outer layers (e.g. get_db dependency) own commit/rollback.
        """
        if not message:
            raise ValueError("message must not be empty")

        start_total = time.perf_counter()

        conversation = await self._get_or_create_conversation(
            tenant_id=tenant_id,
            user_id=user_id,
            conversation_id=conversation_id,
        )

        # Build history from Redis short-term memory, falling back to DB if empty.
        history_start = time.perf_counter()
        history_messages = await self._load_history_for_llm(conversation.id, tenant_id)
        history_ms = int((time.perf_counter() - history_start) * 1000)

        # Optional RAG: retrieve relevant chunks for the current user message.
        rag_messages: list[ChatMessage] = []
        rag_decision_start = time.perf_counter()
        use_rag = await self._should_use_rag(tenant_id=tenant_id, query=message)
        rag_decision_ms = int((time.perf_counter() - rag_decision_start) * 1000)
        rag_ms = 0
        if use_rag:
            rag_start = time.perf_counter()
            rag_messages, _ = await self._build_rag_messages(
                user_id=user_id,
                tenant_id=tenant_id,
                query=message,
            )
            rag_ms = int((time.perf_counter() - rag_start) * 1000)

        web_search_messages: list[ChatMessage] = []
        if web_search:
            web_search_messages = await self._build_web_search_messages(
                message,
                history_messages=history_messages,
            )

        datetime_message = self._datetime_context_message()
        branch_system_prompt = await self._get_branch_system_prompt(tenant_id=tenant_id)
        behavior_message = self._behavior_system_message(
            web_search=web_search,
            branch_system_prompt=branch_system_prompt,
        )
        language_message = self._language_system_message(response_language)
        system_parts: list[ChatMessage] = [datetime_message, behavior_message]
        if language_message is not None:
            system_parts.append(language_message)
        combined_history = [*system_parts, *rag_messages, *web_search_messages, *history_messages]

        # Append the new user message to the history and persist it
        user_msg_row = MessageModel(
            conversation_id=conversation.id,
            tenant_id=tenant_id,
            role="user",
            content=message,
        )
        self._session.add(user_msg_row)

        new_user_msg = ChatMessage(role="user", content=message)
        llm_messages = self._apply_token_budget(combined_history, new_user_msg)

        # Call Azure OpenAI (no streaming), with its own timeout + retry handling
        llm_client, llm_route = self._select_llm(use_rag=use_rag, query=message)
        llm_start = time.perf_counter()
        result = await llm_client.generate_chat_completion(llm_messages)
        llm_ms = int((time.perf_counter() - llm_start) * 1000)

        # Persist assistant message with usage + latency
        assist_msg_row = MessageModel(
            conversation_id=conversation.id,
            tenant_id=tenant_id,
            role="assistant",
            content=result.completion_text,
            prompt_tokens=result.usage.prompt_tokens,
            completion_tokens=result.usage.completion_tokens,
            total_tokens=result.usage.total_tokens,
            model_used=result.model,
            latency_ms=result.latency_ms,
        )
        self._session.add(assist_msg_row)

        # Update Redis short-term memory window with the latest user + assistant messages.
        await self._memory.append_window(
            tenant_id=str(tenant_id),
            conversation_id=str(conversation.id),
            messages=[
                {"role": "user", "content": message},
                {"role": "assistant", "content": result.completion_text},
            ],
        )

        total_ms = int((time.perf_counter() - start_total) * 1000)
        logger.info(
            "ChatService send_message timings",
            extra={
                "tenant_id": str(tenant_id),
                "conversation_id": str(conversation.id),
                "history_ms": history_ms,
                "rag_decision_ms": rag_decision_ms,
                "rag_used": use_rag,
                "rag_ms": rag_ms,
                "llm_ms": llm_ms,
                "total_ms": total_ms,
                "llm_route": llm_route,
                "metric_type": "chat_latency",
            },
        )

        return ChatServiceResult(
            conversation_id=conversation.id,
            assistant_message=result.completion_text,
            usage=result.usage,
        )

    async def stream_message(
        self,
        *,
        user_id: UUID,
        tenant_id: UUID,
        message: str,
        conversation_id: UUID | None = None,
        on_complete: Callable[[TokenUsage], Coroutine[None, None, None]] | None = None,
        response_language: str | None = None,
        web_search: bool = False,
    ) -> AsyncIterator[Any]:
        """Stream an assistant reply token-by-token while ensuring DB persistence on success.

        Flow:
        - Validate input.
        - Get/create conversation and load history.
        - Persist the user message.
        - Stream assistant tokens from Azure OpenAI and yield to caller.
        - On successful completion, persist the full assistant message with usage + latency.

        Transaction handling:
        - Uses the injected session as-is; RLS context must already be set.
        - Does not commit; outer layers own commit/rollback.
        - If an exception (including client disconnect propagated as CancelledError)
          escapes the generator, outer layers should roll back the transaction.
        """
        if not message:
            raise ValueError("message must not be empty")

        start_total = time.perf_counter()

        conversation = await self._get_or_create_conversation(
            tenant_id=tenant_id,
            user_id=user_id,
            conversation_id=conversation_id,
        )

        # Build history from Redis short-term memory, falling back to DB if empty.
        history_start = time.perf_counter()
        history_messages = await self._load_history_for_llm(conversation.id, tenant_id)
        history_ms = int((time.perf_counter() - history_start) * 1000)

        # Optional RAG: retrieve relevant chunks for the current user message.
        rag_messages: list[ChatMessage] = []
        rag_sources: list[str] = []
        rag_decision_start = time.perf_counter()
        use_rag = await self._should_use_rag(tenant_id=tenant_id, query=message)
        rag_decision_ms = int((time.perf_counter() - rag_decision_start) * 1000)
        rag_ms = 0
        if use_rag:
            rag_start = time.perf_counter()
            rag_messages, rag_sources = await self._build_rag_messages(
                user_id=user_id,
                tenant_id=tenant_id,
                query=message,
            )
            rag_ms = int((time.perf_counter() - rag_start) * 1000)

        # Web search context (injected after RAG so document knowledge takes precedence)
        web_search_messages: list[ChatMessage] = []
        if web_search:
            yield {"status": "searching_web"}
            web_search_messages = await self._build_web_search_messages(
                message,
                history_messages=history_messages,
            )

        datetime_message = self._datetime_context_message()
        branch_system_prompt = await self._get_branch_system_prompt(tenant_id=tenant_id)
        behavior_message = self._behavior_system_message(
            web_search=web_search,
            branch_system_prompt=branch_system_prompt,
        )
        language_message = self._language_system_message(response_language)
        system_parts: list[ChatMessage] = [datetime_message, behavior_message]
        if language_message is not None:
            system_parts.append(language_message)
        combined_history = [*system_parts, *rag_messages, *web_search_messages, *history_messages]

        # Persist the new user message
        user_msg_row = MessageModel(
            conversation_id=conversation.id,
            tenant_id=tenant_id,
            role="user",
            content=message,
        )
        self._session.add(user_msg_row)

        # Create a placeholder assistant message row so the frontend can receive
        # a stable message id via the initial SSE meta event. Content and usage
        # fields are filled in once streaming completes successfully.
        assist_msg_row = MessageModel(
            conversation_id=conversation.id,
            tenant_id=tenant_id,
            role="assistant",
            content="",
        )
        self._session.add(assist_msg_row)
        # Flush so that assist_msg_row.id and conversation.id are populated.
        await self._session.flush()

        # Emit initial meta payload with conversation + assistant message id.
        # The API layer will wrap this dict as an SSE "meta" event.
        yield {
            "conversation_id": str(conversation.id),
            "assistant_message_id": str(assist_msg_row.id),
        }

        new_user_msg = ChatMessage(role="user", content=message)
        llm_messages = self._apply_token_budget(combined_history, new_user_msg)

        start = time.perf_counter()
        full_text_parts: list[str] = []
        final_usage: TokenUsage | None = None
        final_model: str | None = None
        first_token_ms: int | None = None

        llm_client, llm_route = self._select_llm(use_rag=use_rag, query=message)
        async for chunk in llm_client.stream_chat_completion(llm_messages):
            if not isinstance(chunk, StreamChunk):
                continue

            if chunk.delta:
                full_text_parts.append(chunk.delta)
                if first_token_ms is None:
                    first_token_ms = int((time.perf_counter() - start) * 1000)
                # Yield raw token text; API layer will wrap as SSE.
                yield chunk.delta

            if chunk.usage is not None:
                final_usage = chunk.usage
            if chunk.model is not None:
                final_model = chunk.model

        latency_ms = int((time.perf_counter() - start) * 1000)

        assistant_text = "".join(full_text_parts)

        # Emit sources only when the LLM actually cited them in the response.
        # This avoids showing "Grounded in X sources" for messages like "Hi" where
        # RAG ran but no document content was used in the answer.
        cited_sources = self._extract_cited_sources(assistant_text, rag_sources)
        if cited_sources:
            yield {"sources": cited_sources}

        # If usage was not provided in the stream, fall back to zeros.
        if final_usage is None:
            final_usage = TokenUsage(prompt_tokens=0, completion_tokens=0, total_tokens=0)

        # Update the placeholder assistant message row with final content + usage.
        assist_msg_row.content = assistant_text
        assist_msg_row.prompt_tokens = final_usage.prompt_tokens
        assist_msg_row.completion_tokens = final_usage.completion_tokens
        assist_msg_row.total_tokens = final_usage.total_tokens
        assist_msg_row.model_used = final_model or ""
        assist_msg_row.latency_ms = latency_ms

        # Update Redis short-term memory window with the latest user + assistant messages.
        await self._memory.append_window(
            tenant_id=str(tenant_id),
            conversation_id=str(conversation.id),
            messages=[
                {"role": "user", "content": message},
                {"role": "assistant", "content": assistant_text},
            ],
        )

        if on_complete is not None:
            await on_complete(final_usage)

        total_ms = int((time.perf_counter() - start_total) * 1000)
        logger.info(
            "ChatService stream_message timings",
            extra={
                "tenant_id": str(tenant_id),
                "conversation_id": str(conversation.id),
                "history_ms": history_ms,
                "rag_decision_ms": rag_decision_ms,
                "rag_used": use_rag,
                "rag_ms": rag_ms,
                "ttft_ms": first_token_ms,
                "llm_stream_ms": latency_ms,
                "total_ms": total_ms,
                "llm_route": llm_route,
                "metric_type": "chat_latency",
            },
        )

    async def delete_conversation(
        self,
        *,
        user_id: UUID,
        tenant_id: UUID,
        conversation_id: UUID,
    ) -> None:
        """Delete a conversation and its messages, and clear Redis short-term memory."""
        stmt: Select[tuple[ConversationModel]] = select(ConversationModel).where(
            ConversationModel.id == conversation_id,
            ConversationModel.tenant_id == tenant_id,
            ConversationModel.user_id == user_id,
        )
        result = await self._session.execute(stmt)
        conversation = result.scalars().one_or_none()
        if conversation is None:
            raise ValueError("Conversation not found or does not belong to this tenant/user")

        await self._session.delete(conversation)

        # Best-effort Redis cleanup of short-term memory window.
        try:
            await self._memory.delete_window(
                tenant_id=str(tenant_id),
                conversation_id=str(conversation_id),
            )
        except Exception as exc:
            logger.warning(
                "Failed to delete Redis memory window for conversation",
                extra={"tenant_id": str(tenant_id), "conversation_id": str(conversation_id)},
                exc_info=exc,
            )

    async def _get_or_create_conversation(
        self,
        *,
        tenant_id: UUID,
        user_id: UUID,
        conversation_id: UUID | None,
    ) -> ConversationModel:
        if conversation_id is not None:
            stmt: Select[tuple[ConversationModel]] = select(ConversationModel).where(
                ConversationModel.id == conversation_id,
                ConversationModel.tenant_id == tenant_id,
                ConversationModel.user_id == user_id,
            )
            result = await self._session.execute(stmt)
            conversation = result.scalars().one_or_none()
            if conversation is None:
                raise ValueError("Conversation not found or does not belong to this tenant/user")
            return conversation

        conversation = ConversationModel(
            tenant_id=tenant_id,
            user_id=user_id,
        )
        self._session.add(conversation)
        await self._session.flush()  # populate conversation.id
        return conversation

    async def _load_history(
        self,
        conversation_id: UUID,
        tenant_id: UUID,
    ) -> list[MessageModel]:
        """Load existing messages ordered by created_at (ascending) for the conversation."""
        stmt: Select[tuple[MessageModel]] = (
            select(MessageModel)
            .where(
                MessageModel.conversation_id == conversation_id,
                MessageModel.tenant_id == tenant_id,
            )
            .order_by(MessageModel.created_at.asc())
        )
        result = await self._session.execute(stmt)
        return list(result.scalars().all())

    async def _load_history_for_llm(
        self,
        conversation_id: UUID,
        tenant_id: UUID,
    ) -> list[ChatMessage]:
        """Load history formatted for LLM, preferring Redis window over DB.

        - First tries Redis short-term memory window.
        - If empty, falls back to DB-backed history.
        """
        # Try Redis-backed short-term memory first.
        window = await self._memory.get_window(
            tenant_id=str(tenant_id),
            conversation_id=str(conversation_id),
        )
        if window:
            return [ChatMessage(role=item["role"], content=item["content"]) for item in window]

        # Fallback: load full history from DB and map to ChatMessage.
        db_messages = await self._load_history(conversation_id, tenant_id)
        return [ChatMessage(role=m.role, content=m.content) for m in db_messages]

    async def _build_rag_messages(
        self,
        *,
        user_id: UUID,
        tenant_id: UUID,
        query: str,
    ) -> tuple[list[ChatMessage], list[str]]:
        """Retrieve relevant chunks and construct a system prompt with injected context.

        - Uses RetrievalService to fetch top K chunks for the query.
        - Applies a separate approximate token budget for injected context.
        - Returns zero or one system messages containing concatenated chunks.
        - Logs when RAG is used (or when no chunks are found).
        """
        if not query or not query.strip():
            return [], []

        service = RetrievalService(self._session, llm_service=self._llm)
        try:
            chunks = await service.retrieve_relevant_chunks(
                query=query,
                tenant_id=tenant_id,
                user_id=user_id,
                top_k=self._rag_top_k,
            )
        except Exception as exc:
            logger.warning("RAG retrieval failed; proceeding without context: %s", exc)
            return [], []

        if not chunks:
            logger.info(
                "RAG lookup returned no chunks",
                extra={"tenant_id": str(tenant_id)},
            )
            # Signal to the model that no document context was found (RAG-first: avoid pretending general knowledge is from docs).
            no_context_msg = (
                "No relevant passages were found in the user's documents. "
                "Answer from general knowledge if appropriate, or say it's not in their documents."
            )
            return [ChatMessage(role="system", content=no_context_msg)], []

        # Apply a simple approximate token budget over chunk contents.
        used_chunks: list[RetrievedChunk] = []
        used_tokens = 0
        for ch in chunks:
            text = ch.content or ""
            # Reuse token estimator on a temporary ChatMessage.
            tokens = self._estimate_tokens_for_message(ChatMessage(role="system", content=text))
            if used_tokens + tokens > self._rag_max_tokens and used_chunks:
                break
            used_chunks.append(ch)
            used_tokens += tokens

        if not used_chunks:
            # If even the first chunk exceeds rag_max_tokens, just skip RAG.
            logger.info(
                "RAG context skipped; first chunk exceeds rag_max_tokens",
                extra={"tenant_id": str(tenant_id), "rag_max_tokens": self._rag_max_tokens},
            )
            return [], []

        context_lines: list[str] = []
        for idx, ch in enumerate(used_chunks, start=1):
            text = ch.content or ""
            if ch.filename and ch.page_number is not None:
                ref = f"[{ch.filename}, Page {ch.page_number}]"
            elif ch.filename:
                ref = f"[{ch.filename}]"
            else:
                ref = None
            if ref:
                context_lines.append(f"{ref}\n{text.strip()}\n")
            else:
                context_lines.append(f"{text.strip()}\n")

        system_content = (
            "The following passages were retrieved from the user's uploaded documents.\n"
            "Each passage header shows its source label in square brackets, "
            "e.g. [contract.pdf, Page 5] or [report.docx].\n\n"
            "MANDATORY CITATION RULES — these override all persona, style, or tone instructions:\n"
            "- After every fact or claim drawn from a passage, immediately append its source "
            "label in square brackets exactly as shown in the passage header, "
            "e.g. [contract.pdf, Page 5] or [report.docx].\n"
            "- Never omit the bracket citation. Even if your response style is conversational "
            "or uses a persona, the inline source labels are required.\n"
            "- If a fact comes from multiple passages, cite all labels together: "
            "[contract.pdf, Page 3][policy.pdf, Page 7].\n"
            "- If the passages do not cover the question, answer from general knowledge "
            "and prefix that part with 'Based on general knowledge:'.\n\n"
            "Use ONLY the context below if it is relevant to the user's question. "
            "If the context is insufficient, say so briefly and answer from general knowledge.\n\n"
            "[CONTEXT]\n"
            + "\n".join(context_lines)
            + "\n[/CONTEXT]"
        )

        sources = list({ch.filename for ch in used_chunks if ch.filename})

        logger.info(
            "RAG context applied",
            extra={
                "tenant_id": str(tenant_id),
                "rag_chunks_used": len(used_chunks),
                "rag_tokens_approx": used_tokens,
                "rag_top_k": self._rag_top_k,
            },
        )

        return [ChatMessage(role="system", content=system_content)], sources

    async def _generate_search_query(
        self,
        *,
        message: str,
        history_messages: list[ChatMessage],
    ) -> str:
        """Rewrite the user message into a web search query using recent conversation context."""
        text = (message or "").strip()
        if not text:
            return ""

        try:
            # Last few turns only — fast and enough for follow-ups like "what about 2024?"
            recent = history_messages[-4:] if len(history_messages) > 4 else history_messages
            history_lines: list[str] = []
            for m in recent:
                role = "User" if m.role == "user" else "Assistant"
                chunk = (m.content or "")[:400]
                history_lines.append(f"{role}: {chunk}")
            history_text = "\n".join(history_lines)

            clock = self._clock_context_string()
            system_content = (
                "You turn the latest user message into a single web search query, using the "
                "recent conversation only when needed to resolve references or missing entities.\n\n"
                "Output rules:\n"
                "- Return only the query text: no labels, quotes, markdown, or explanation.\n"
                "- If the latest message is short or uses pronouns, infer the subject from earlier turns.\n"
                "- Add names, tickers, products, or places that are implied but not repeated.\n"
                "- For 'today', 'yesterday', 'latest', 'last night', or 'current', use the dates in "
                "the time context below (include explicit calendar dates and year in the query when helpful).\n"
                "- Include years, dates, or time ranges when the user cares about when something happened.\n"
                "- Prefer English for general web search; use Swedish or local terms when the topic is "
                "clearly tied to Sweden (places, institutions, Swedish-only content).\n"
                "- At most 12 words; omit question words and filler (e.g. what, how, tell me, find, please, search).\n"
                "- No trailing punctuation."
            )

            rewrite_messages = [
                ChatMessage(role="system", content=system_content),
                ChatMessage(
                    role="user",
                    content=(
                        f"Time context:\n{clock}\n\n"
                        f"Recent conversation:\n{history_text}\n\n"
                        f"Latest user message: {text}\n\n"
                        "Search query:"
                    ),
                ),
            ]

            llm_client = self._llm_fast or self._llm
            result = await llm_client.generate_chat_completion(rewrite_messages)
            query = result.completion_text.strip().strip('"').strip("'")
            query = " ".join(query.split())
            if not query:
                return text
            logger.info(
                "Search query rewritten: '%s' → '%s'",
                text[:80],
                query[:200],
            )
            return query

        except Exception as exc:
            logger.warning(
                "Query rewrite failed, falling back to raw message: %s",
                exc,
            )
            return text

    async def _build_web_search_messages(
        self,
        message: str,
        history_messages: list[ChatMessage] | None = None,
    ) -> list[ChatMessage]:
        """Fetch live web results via Brave Search and return as a system context message."""
        text = (message or "").strip()
        if not text:
            return []

        search_query = await self._generate_search_query(
            message=text,
            history_messages=history_messages or [],
        )
        search_query = (search_query or "").strip()
        if not search_query:
            return []

        results = await self._brave.search(search_query)
        if not results:
            return []

        lines: list[str] = ["Here are recent web search results relevant to the user's query:\n"]
        for i, r in enumerate(results, start=1):
            lines.append(f"[{i}] {r.title}")
            lines.append(f"URL: {r.url}")
            # Use full page content if we fetched it successfully,
            # otherwise fall back to the Brave snippet
            if r.page_content:
                lines.append(r.page_content)
            elif r.description:
                lines.append(r.description)
            lines.append("")

        now = datetime.now(self._chat_tz)
        today_s = now.date().isoformat()
        yesterday_s = (now.date() - timedelta(days=1)).isoformat()
        lines.append(
            "Use the content above to give an accurate, detailed answer. "
            "Cite sources by their [number] when referencing specific data. "
            "If the content contains tables or lists of numbers, extract "
            "and present them clearly in your answer.\n"
            f"If sources describe a different calendar date than 'today' or 'yesterday' for the user, say so. "
            f"Today's local date ({self._chat_tz}): {today_s}; yesterday: {yesterday_s}."
        )

        return [ChatMessage(role="system", content="\n".join(lines))]

    def _estimate_tokens_for_message(self, message: ChatMessage) -> int:
        """Very rough token estimate based on content length.

        We assume ~4 characters per token and add a small constant per message.
        This is intentionally approximate and fast.
        """
        content = message.content or ""
        approx = max(1, len(content) // 4)
        # Add a small overhead for role and formatting.
        return approx + 4

    def _apply_token_budget(
        self,
        history: list[ChatMessage],
        new_user_message: ChatMessage,
    ) -> list[ChatMessage]:
        """Apply approximate token budget to history + latest user message.

        - Max context tokens is configurable via self._max_context_tokens.
        - Always keeps:
          - all system messages
          - the latest user message (new_user_message)
        - If over budget, drops oldest non-system, non-latest-user messages first.
        - Logs when trimming happens.
        """
        # If budget is disabled or non-positive, return as-is.
        if self._max_context_tokens <= 0:
            return [*history, new_user_message]

        messages: list[ChatMessage] = [*history, new_user_message]
        # Indices of messages that must always be kept.
        required_indices: set[int] = {
            idx for idx, m in enumerate(messages) if m.role == "system"
        }
        latest_user_index = max(
            (idx for idx, m in enumerate(messages) if m.role == "user"),
            default=len(messages) - 1,
        )
        required_indices.add(latest_user_index)

        token_estimates = [self._estimate_tokens_for_message(m) for m in messages]
        total_tokens = sum(token_estimates)

        if total_tokens <= self._max_context_tokens:
            return messages

        before_tokens = total_tokens

        # Candidates for removal: all indices except required ones, in chronological order.
        candidate_indices = [i for i in range(len(messages)) if i not in required_indices]

        # Drop oldest candidates first until within budget or no candidates remain.
        while total_tokens > self._max_context_tokens and candidate_indices:
            idx = candidate_indices.pop(0)
            removed_tokens = token_estimates[idx]
            total_tokens -= removed_tokens

            # Remove the message and its token estimate.
            messages.pop(idx)
            token_estimates.pop(idx)

            # Adjust indices after removal.
            required_indices = {
                (i - 1 if i > idx else i) for i in required_indices
            }
            candidate_indices = [
                (i - 1 if i > idx else i) for i in candidate_indices
            ]

        if total_tokens > self._max_context_tokens:
            # We are still over budget but can no longer remove any messages without
            # violating the "always keep" rules. Log and proceed with the minimal set.
            logger.info(
                "ChatService token trimming reached minimum set but still over budget "
                "(approx %s tokens, budget %s)",
                total_tokens,
                self._max_context_tokens,
            )
            return messages

        # Log successful trimming.
        logger.info(
            "ChatService trimmed context from approx %s tokens to %s tokens "
            "using max budget %s",
            before_tokens,
            total_tokens,
            self._max_context_tokens,
        )
        return messages


