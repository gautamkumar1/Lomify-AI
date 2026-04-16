from uuid import UUID
from datetime import datetime
from typing import Literal
import asyncio
import json

from fastapi import APIRouter, Depends, HTTPException, Response, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from redis.asyncio import Redis
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser
from app.core.config import get_settings
from app.core.dependencies import get_db, get_redis_client
from app.core.token_budget import (
    TokenBudgetExceeded,
    check_budget,
    get_remaining,
    record_usage,
)
from app.infrastructure.database.context import set_request_tenant_id
from app.infrastructure.database.models.conversation_model import ConversationModel
from app.infrastructure.database.models.message_model import MessageModel
from app.llm.errors import AzureOpenAIError
from app.orchestration.chat_service import ChatService, ChatServiceResult

router = APIRouter(prefix="/chat", tags=["chat"])


_ALLOWED_RESPONSE_LANGUAGES = {"en", "sv"}


class ChatRequest(BaseModel):
    conversation_id: str | None = Field(
        default=None,
        description=(
            "Existing conversation ID as UUID. "
            "If a non-UUID temporary ID is provided, it will be ignored and a new conversation will be created."
        ),
    )
    message: str = Field(..., min_length=1, description="User message content")
    language: str | None = Field(
        default=None,
        description="Response language code, e.g. 'en', 'sv'. If omitted, default is English.",
    )
    web_search: bool = Field(
        default=False,
        description="If true, fetch live web results via Brave Search and inject as context.",
    )


class ChatResponse(BaseModel):
    conversation_id: UUID
    message: str


class ErrorResponse(BaseModel):
    error: dict


def _normalize_conversation_id(raw_id: str | None) -> UUID | None:
    """
    Convert a raw conversation_id value from the client into a UUID, or None.

    Frontend may send temporary non-UUID IDs (e.g. 'temp-...') before a real
    conversation has been created. In that case we treat the value as if no
    conversation_id was provided so that a new conversation is created.
    """
    if raw_id is None or not str(raw_id).strip():
        return None
    try:
        return UUID(str(raw_id))
    except ValueError:
        return None


@router.post(
    "/",
    response_model=ChatResponse,
    responses={
        400: {"model": ErrorResponse},
        429: {"model": ErrorResponse},
        502: {"model": ErrorResponse},
    },
)
async def post_chat(
    body: ChatRequest,
    current_user: CurrentUser,
    response: Response,
    session: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis_client),
) -> ChatResponse:
    """Chat endpoint: takes message (and optional conversation_id), returns assistant reply. Enforces token budget."""
    settings = get_settings()
    limit = settings.token_budget_monthly_limit
    if limit > 0:
        try:
            await check_budget(redis, str(current_user.tenant_id), limit)
        except TokenBudgetExceeded as e:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail={
                    "code": "token_budget_exceeded",
                    "message": f"Monthly token budget exceeded (used={e.used}, limit={e.limit})",
                },
            ) from e

    response_language = body.language if body.language in _ALLOWED_RESPONSE_LANGUAGES else None
    conversation_id = _normalize_conversation_id(body.conversation_id)
    service = ChatService(session=session)
    try:
        result: ChatServiceResult = await service.send_message(
            user_id=current_user.id,
            tenant_id=current_user.tenant_id,
            message=body.message,
            conversation_id=conversation_id,
            response_language=response_language,
            web_search=body.web_search,
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "validation_error", "message": str(e)},
        )
    except AzureOpenAIError as e:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail={"code": e.code, "message": e.message},
        )
    except Exception as e:  # pragma: no cover
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"code": "internal_error", "message": "Unexpected error while processing chat"},
        ) from e

    if limit > 0:
        await record_usage(
            redis,
            str(current_user.tenant_id),
            result.usage.prompt_tokens,
            result.usage.completion_tokens,
        )
        remaining = await get_remaining(redis, str(current_user.tenant_id), limit)
        response.headers["X-Token-Budget-Remaining"] = str(remaining)

    return ChatResponse(conversation_id=result.conversation_id, message=result.assistant_message)


@router.post(
    "/stream",
    response_class=StreamingResponse,
    responses={
        400: {"model": ErrorResponse},
        429: {"model": ErrorResponse},
        502: {"model": ErrorResponse},
    },
)
async def post_chat_stream(
    body: ChatRequest,
    current_user: CurrentUser,
    session: AsyncSession = Depends(get_db),
    redis: Redis = Depends(get_redis_client),
) -> StreamingResponse:
    """Streaming chat endpoint using Server-Sent Events (SSE). Enforces token budget."""
    settings = get_settings()
    limit = settings.token_budget_monthly_limit
    if limit > 0:
        try:
            await check_budget(redis, str(current_user.tenant_id), limit)
        except TokenBudgetExceeded as e:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail={
                    "code": "token_budget_exceeded",
                    "message": f"Monthly token budget exceeded (used={e.used}, limit={e.limit})",
                },
            ) from e

    response_language = body.language if body.language in _ALLOWED_RESPONSE_LANGUAGES else None
    conversation_id = _normalize_conversation_id(body.conversation_id)
    service = ChatService(session=session)
    tenant_str = str(current_user.tenant_id)

    def _sse_event(data: dict | str, event: str | None = None) -> str:
        payload = data if isinstance(data, str) else json.dumps(data)
        if event:
            return f"event: {event}\ndata: {payload}\n\n"
        return f"data: {payload}\n\n"

    async def on_complete(usage):
        if limit > 0:
            await record_usage(redis, tenant_str, usage.prompt_tokens, usage.completion_tokens)

    async def event_generator():
        try:
            async for item in service.stream_message(
                user_id=current_user.id,
                tenant_id=current_user.tenant_id,
                message=body.message,
                conversation_id=conversation_id,
                on_complete=on_complete,
                response_language=response_language,
                web_search=body.web_search,
            ):
                if isinstance(item, dict):
                    if "status" in item:
                        yield _sse_event(item, event="status")
                    elif "sources" in item:
                        yield _sse_event(item, event="sources")
                    else:
                        yield _sse_event(item, event="meta")
                else:
                    yield _sse_event({"delta": item})
        except ValueError as e:
            payload = {"code": "validation_error", "message": str(e)}
            yield _sse_event(payload, event="error")
            raise
        except AzureOpenAIError as e:
            payload = {"code": e.code, "message": e.message}
            yield _sse_event(payload, event="error")
            raise
        except asyncio.CancelledError:
            raise
        except Exception:
            payload = {"code": "internal_error", "message": "Unexpected error while processing chat"}
            yield _sse_event(payload, event="error")
            raise

    headers = {
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
        "X-Accel-Buffering": "no",
    }
    if limit > 0:
        remaining = await get_remaining(redis, tenant_str, limit)
        headers["X-Token-Budget-Remaining"] = str(remaining)

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers=headers,
    )


class MessageItem(BaseModel):
    id: UUID
    role: Literal["user", "assistant", "system"]
    content: str
    created_at: datetime
    prompt_tokens: int | None = None
    completion_tokens: int | None = None
    total_tokens: int | None = None
    model_used: str | None = None
    latency_ms: int | None = None


class ConversationMessagesResponse(BaseModel):
    conversation_id: UUID
    messages: list[MessageItem]

class ConversationListItem(BaseModel):
    conversation_id: UUID
    title: str | None = None
    created_at: str
    updated_at: str
    last_message_at: str | None = None
    last_message_preview: str | None = None
    message_count: int

class ConversationListResponse(BaseModel):
    conversations: list[ConversationListItem]

@router.get(
    "/history",
    response_model=ConversationListResponse,
)

async def list_chat_history(
    current_user: CurrentUser,
    session: AsyncSession = Depends(get_db),
) -> ConversationListResponse:
    """Return all conversations for the current user (for chat history/sidebar)."""
    await set_request_tenant_id(session, current_user.tenant_id)

    counts_subq = (
        select(
            MessageModel.conversation_id.label("conversation_id"),
            func.count(MessageModel.id).label("message_count"),
            func.max(MessageModel.created_at).label("last_message_at"),
        )
        .where(MessageModel.tenant_id == current_user.tenant_id)
        .group_by(MessageModel.conversation_id)
        .subquery()
    )

    last_msg_subq = (
        select(
            MessageModel.conversation_id.label("conversation_id"),
            MessageModel.content.label("content"),
            func.row_number()
            .over(
                partition_by=MessageModel.conversation_id,
                order_by=MessageModel.created_at.desc(),
            )
            .label("rn"),
        )
        .where(MessageModel.tenant_id == current_user.tenant_id)
        .subquery()
    )

    title_subq = (
        select(
            MessageModel.conversation_id.label("conversation_id"),
            MessageModel.content.label("content"),
            func.row_number()
            .over(
                partition_by=MessageModel.conversation_id,
                order_by=MessageModel.created_at.asc(),
            )
            .label("rn"),
        )
        .where(
            MessageModel.tenant_id == current_user.tenant_id,
            MessageModel.role == "user",
        )
        .subquery()
    )

    stmt = (
        select(
            ConversationModel.id,
            ConversationModel.created_at,
            ConversationModel.updated_at,
            counts_subq.c.message_count,
            counts_subq.c.last_message_at,
            last_msg_subq.c.content.label("last_message_preview"),
            title_subq.c.content.label("title"),
        )
        .join(
            counts_subq,
            counts_subq.c.conversation_id == ConversationModel.id,
            isouter=True,
        )
        .join(
            last_msg_subq,
            (last_msg_subq.c.conversation_id == ConversationModel.id)
            & (last_msg_subq.c.rn == 1),
            isouter=True,
        )
        .join(
            title_subq,
            (title_subq.c.conversation_id == ConversationModel.id)
            & (title_subq.c.rn == 1),
            isouter=True,
        )
        .where(
            ConversationModel.tenant_id == current_user.tenant_id,
            ConversationModel.user_id == current_user.id,
        )
        .order_by(
            counts_subq.c.last_message_at.desc().nulls_last(),
            ConversationModel.created_at.desc(),
        )
    )

    result = await session.execute(stmt)
    rows = result.all()

    conversations = [
        ConversationListItem(
            conversation_id=row.id,
            title=row.title,
            created_at=row.created_at.isoformat(),
            updated_at=row.updated_at.isoformat(),
            last_message_at=row.last_message_at.isoformat() if row.last_message_at else None,
            last_message_preview=row.last_message_preview,
            message_count=row.message_count or 0,
        )
        for row in rows
    ]

    return ConversationListResponse(conversations=conversations)

@router.get(
    "/{conversation_id}",
    response_model=ConversationMessagesResponse,
    responses={404: {"model": ErrorResponse}},
)
async def get_conversation_messages(
    conversation_id: UUID,
    current_user: CurrentUser,
    session: AsyncSession = Depends(get_db),
) -> ConversationMessagesResponse:
    """Return ordered messages for a conversation, tenant- and user-safe."""
    # Ensure conversation belongs to this user and tenant (RLS also applies)
    conv_result = await session.execute(
        select(ConversationModel).where(
            ConversationModel.id == conversation_id,
            ConversationModel.tenant_id == current_user.tenant_id,
            ConversationModel.user_id == current_user.id,
        )
    )
    conversation = conv_result.scalars().one_or_none()
    if conversation is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "not_found", "message": "Conversation not found"},
        )

    msg_result = await session.execute(
        select(MessageModel)
        .where(
            MessageModel.conversation_id == conversation_id,
            MessageModel.tenant_id == current_user.tenant_id,
        )
        .order_by(MessageModel.created_at.asc())
    )
    rows = list(msg_result.scalars().all())
    messages = [
        MessageItem(
            id=m.id,
            role=m.role,  # type: ignore[arg-type]
            content=m.content,
            created_at=m.created_at,
            prompt_tokens=m.prompt_tokens,
            completion_tokens=m.completion_tokens,
            total_tokens=m.total_tokens,
            model_used=m.model_used,
            latency_ms=m.latency_ms,
        )
        for m in rows
    ]

    return ConversationMessagesResponse(conversation_id=conversation.id, messages=messages)

@router.delete(
    "/{conversation_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    responses={404: {"model": ErrorResponse}}
)
async def delete_conversation(
    conversation_id: UUID,
    current_user: CurrentUser,
    session: AsyncSession = Depends(get_db),
) -> Response:
    """Delete a conversation and its messages; tenant- and user-safe."""
    service = ChatService(session=session)
    try:
        await service.delete_conversation(
            user_id=current_user.id,
            tenant_id=current_user.tenant_id,
            conversation_id=conversation_id,
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "not_found", "message": str(e)},
        )

    return Response(status_code=status.HTTP_204_NO_CONTENT)
