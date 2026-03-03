"""ChatService: orchestrates conversations and messages with Azure OpenAI.

Responsibilities:
- Accept user_id, tenant_id, optional conversation_id, and a user message
- Create conversation when needed
- Load existing messages ordered by created_at
- Format into Azure OpenAI ChatMessage list
- Call AzureOpenAIService (no streaming, no embeddings)
- Persist user + assistant messages with usage and latency
- Return conversation_id and assistant message text

This module does not:
- Use Redis
- Perform RAG or memory window trimming
- Expose controllers (should be used by higher orchestration/router layers)
"""
from __future__ import annotations

from dataclasses import dataclass
from typing import List
from uuid import UUID

from sqlalchemy import Select, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.infrastructure.database.models.conversation_model import ConversationModel
from app.infrastructure.database.models.message_model import MessageModel
from app.llm.azure_openai_service import AzureOpenAIService
from app.llm.schemas import ChatMessage


@dataclass
class ChatServiceResult:
    conversation_id: UUID
    assistant_message: str


class ChatService:
    """Chat service that persists conversations/messages and calls AzureOpenAIService."""

    def __init__(
        self,
        session: AsyncSession,
        llm_service: AzureOpenAIService | None = None,
    ) -> None:
        self._session = session
        self._llm = llm_service or AzureOpenAIService()

    async def send_message(
        self,
        *,
        user_id: UUID,
        tenant_id: UUID,
        message: str,
        conversation_id: UUID | None = None,
    ) -> ChatServiceResult:
        """Send a user message, get assistant reply, and persist both messages.

        Transaction handling:
        - Uses the injected session as-is (no nested begin()). RLS app.tenant_id
          must be set by the caller before invoking this method.
        - Does not commit; outer layers (e.g. get_db dependency) own commit/rollback.
        """
        if not message:
            raise ValueError("message must not be empty")

        # Use the request session as-is; get_db sets app.tenant_id and will commit at end.
        # Do not start a nested transaction (session.begin()) so RLS context is preserved.
        conversation = await self._get_or_create_conversation(
            tenant_id=tenant_id,
            user_id=user_id,
            conversation_id=conversation_id,
        )

        history_messages = await self._load_history(conversation.id, tenant_id)

        # Append the new user message to the history and persist it
        user_msg_row = MessageModel(
            conversation_id=conversation.id,
            tenant_id=tenant_id,
            role="user",
            content=message,
        )
        self._session.add(user_msg_row)

        llm_messages: List[ChatMessage] = [
            ChatMessage(role=m.role, content=m.content) for m in history_messages
        ]
        llm_messages.append(ChatMessage(role="user", content=message))

        # Call Azure OpenAI (no streaming), with its own timeout + retry handling
        result = await self._llm.generate_chat_completion(llm_messages)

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

        return ChatServiceResult(
            conversation_id=conversation.id,
            assistant_message=result.completion_text,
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

