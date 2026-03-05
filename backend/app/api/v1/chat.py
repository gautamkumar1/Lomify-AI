from uuid import UUID
from datetime import datetime
from typing import Literal
import asyncio
import json

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentUser
from app.core.dependencies import get_db
from app.infrastructure.database.models.conversation_model import ConversationModel
from app.infrastructure.database.models.message_model import MessageModel
from app.llm.errors import AzureOpenAIError
from app.orchestration.chat_service import ChatService, ChatServiceResult

router = APIRouter(prefix="/chat", tags=["chat"])


class ChatRequest(BaseModel):
    conversation_id: UUID | None = Field(
        default=None,
        description="Existing conversation ID; omit to start a new one",
    )
    message: str = Field(..., min_length=1, description="User message content")


class ChatResponse(BaseModel):
    conversation_id: UUID
    message: str


class ErrorResponse(BaseModel):
    error: dict


@router.post("/", response_model=ChatResponse, responses={400: {"model": ErrorResponse}, 502: {"model": ErrorResponse}})
async def post_chat(
    body: ChatRequest,
    current_user: CurrentUser,
    session: AsyncSession = Depends(get_db),
) -> ChatResponse:
    """Chat endpoint: takes message (and optional conversation_id), returns assistant reply."""
    service = ChatService(session=session)
    try:
        result: ChatServiceResult = await service.send_message(
            user_id=current_user.id,
            tenant_id=current_user.tenant_id,
            message=body.message,
            conversation_id=body.conversation_id,
        )
        return ChatResponse(conversation_id=result.conversation_id, message=result.assistant_message)
    except ValueError as e:
        # Validation / domain error
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"code": "validation_error", "message": str(e)},
        )
    except AzureOpenAIError as e:
        # Upstream LLM failure
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail={"code": e.code, "message": e.message},
        )
    except Exception as e:  # pragma: no cover
        # Generic fallback; avoid leaking internals
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={"code": "internal_error", "message": "Unexpected error while processing chat"},
        ) from e


@router.post(
    "/stream",
    response_class=StreamingResponse,
    responses={
        400: {"model": ErrorResponse},
        502: {"model": ErrorResponse},
    },
)
async def post_chat_stream(
    body: ChatRequest,
    current_user: CurrentUser,
    session: AsyncSession = Depends(get_db),
) -> StreamingResponse:
    """Streaming chat endpoint using Server-Sent Events (SSE)."""
    service = ChatService(session=session)

    async def event_generator():
        try:
            async for token in service.stream_message(
                user_id=current_user.id,
                tenant_id=current_user.tenant_id,
                message=body.message,
                conversation_id=body.conversation_id,
            ):
                # Standard SSE data event; client receives raw token text.
                yield f"data: {token}\n\n"
        except ValueError as e:
            payload = {"code": "validation_error", "message": str(e)}
            yield f"event: error\ndata: {json.dumps(payload)}\n\n"
            raise
        except AzureOpenAIError as e:
            payload = {"code": e.code, "message": e.message}
            yield f"event: error\ndata: {json.dumps(payload)}\n\n"
            raise
        except asyncio.CancelledError:
            # Client disconnected; propagate so outer layers can roll back.
            raise
        except Exception:
            payload = {"code": "internal_error", "message": "Unexpected error while processing chat"}
            yield f"event: error\ndata: {json.dumps(payload)}\n\n"
            raise

    return StreamingResponse(event_generator(), media_type="text/event-stream")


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

