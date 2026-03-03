from fastapi import APIRouter

from app.api.v1 import auth, chat

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/v1")
api_router.include_router(chat.router, prefix="/v1")
