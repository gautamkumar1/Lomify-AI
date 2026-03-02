from fastapi import FastAPI

from app.api.router import api_router
from app.lifespan import lifespan

app = FastAPI(
    title="Lomex AI Operator",
    description="Multi-tenant, EU-compliant, agent-ready AI platform",
    version="0.1.0",
    lifespan=lifespan,
)

app.include_router(api_router, prefix="/api")


@app.get("/")
async def root() -> dict:
    return {
        "message": "Lomex AI Operator API",
        "docs": "/docs",
        "health": "/health",
        "api": "/api/v1",
    }


@app.get("/health")
async def health() -> dict:
    return {"status": "ok"}
