"""Request ID middleware: generate trace ID per request, set header and logging context."""

import uuid

import structlog
from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response


class RequestIDMiddleware(BaseHTTPMiddleware):
    """
    Assigns a unique request_id (UUID) to each request, sets it on request.state,
    adds X-Request-ID to the response, and binds it to structlog context so all
    logs for that request include request_id (for tracing and incident response).
    """

    async def dispatch(self, request: Request, call_next: object) -> Response:
        request_id = request.headers.get("x-request-id") or str(uuid.uuid4())
        request.state.request_id = request_id
        structlog.contextvars.bind_contextvars(request_id=request_id)
        try:
            response = await call_next(request)
        finally:
            structlog.contextvars.clear_contextvars()
        if not response.headers.get("x-request-id"):
            response.headers["x-request-id"] = request_id
        return response
