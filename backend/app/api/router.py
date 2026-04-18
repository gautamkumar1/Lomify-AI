from fastapi import APIRouter

from app.api.v1 import admin, auth, chat, cms, documents, audio, usage

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/v1")
api_router.include_router(chat.router, prefix="/v1")
api_router.include_router(documents.router, prefix="/v1")
api_router.include_router(admin.router, prefix="/v1")
api_router.include_router(audio.router, prefix="/v1")
api_router.include_router(usage.router, prefix="/v1")
api_router.include_router(cms.router, prefix="/v1")
