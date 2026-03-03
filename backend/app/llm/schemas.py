"""Schemas for chat completion: messages and result. No streaming, no embeddings."""
from typing import Literal

from pydantic import BaseModel, Field


class ChatMessage(BaseModel):
    """Single chat message for completion input."""
    role: Literal["system", "user", "assistant"] = Field(..., description="Message role")
    content: str = Field(..., description="Message content")


class TokenUsage(BaseModel):
    """Token counts from the completion response."""
    prompt_tokens: int = Field(..., ge=0)
    completion_tokens: int = Field(..., ge=0)
    total_tokens: int = Field(..., ge=0)


class ChatResult(BaseModel):
    """Result of a non-streaming chat completion."""
    completion_text: str = Field(..., description="Assistant reply text")
    usage: TokenUsage = Field(..., description="Token usage")
    model: str = Field(..., description="Model/deployment used")
    latency_ms: int = Field(..., ge=0, description="Latency in milliseconds")
