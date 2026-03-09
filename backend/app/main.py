from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.router import api_router
from app.lifespan import lifespan

app = FastAPI(
    title="Lomex AI Operator",
    description="Multi-tenant, EU-compliant, agent-ready AI platform",
    version="0.1.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:8229",
        "http://127.0.0.1:8229",    
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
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
@app.post("/health")
async def health() -> dict:
    from app.infrastructure.cache.redis_client import redis_health_check
    redis_ok = await redis_health_check()
    return {"status": "ok", "redis": "ok" if redis_ok else "unavailable"}
