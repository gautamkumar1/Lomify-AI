from functools import lru_cache
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # App
    port: int = Field(default=5000, description="Application port")
    node_env: str = Field(default="development", alias="NODE_ENV")
    app_debug: bool = Field(default=False, description="Debug mode (env: APP_DEBUG)")
    cors_origins: str = Field(
        default="http://localhost:8229,http://127.0.0.1:8229,http://116.202.210.102:5003",
        description="Comma-separated CORS allowed origins (e.g. frontend URL when deployed)",
    )

    # Database
    database_url: str = Field(
        default="postgresql+asyncpg://localhost/lomex_ai",
        description="PostgreSQL connection URL",
    )

    # Redis
    redis_host: str = Field(default="localhost", description="Redis host")
    redis_port: int = Field(default=6379, description="Redis port")
    redis_db: int = Field(default=0, description="Redis DB number")

    @property
    def redis_url(self) -> str:
        return f"redis://{self.redis_host}:{self.redis_port}/{self.redis_db}"

    # Auth — JWT & cookies
    secret_key: str = Field(
        default="change-me-in-production-min-32-chars",
        min_length=32,
        description="Secret key for JWT signing and cookie signing",
    )
    jwt_algorithm: str = Field(default="HS256", description="JWT algorithm")
    jwt_access_expire_minutes: int = Field(default=60, description="Access token TTL")
    jwt_refresh_expire_days: int = Field(default=7, description="Refresh token TTL in days")
    jwt_issuer: str = Field(default="lomex-ai", description="JWT issuer claim")
    jwt_audience: str = Field(default="lomex-ai-app", description="JWT audience")

    # Cookie
    cookie_name: str = Field(default="lomex_session", description="Session cookie name")
    cookie_domain: str | None = Field(default=None, description="Cookie domain (e.g. .lomex.ai)")
    cookie_secure: bool = Field(
        default=False,
        description="Only send cookie over HTTPS (True in production)",
    )
    cookie_same_site: Literal["lax", "strict", "none"] = Field(
        default="lax",
        description="SameSite cookie attribute",
    )
    cookie_httponly: bool = Field(default=True, description="HttpOnly cookie")
    cookie_max_age_seconds: int = Field(
        default=86400,
        description="Session cookie max age (default 24h)",
    )

    # Azure OpenAI
    azure_openai_endpoint: str = Field(default="", description="Azure OpenAI endpoint")
    azure_openai_api_key: str = Field(default="", description="Azure OpenAI API key")
    azure_openai_deployment: str = Field(default="gpt-5-mini", description="Chat/completions deployment name")
    azure_openai_embedding_deployment: str = Field(
        default="text-embedding-3-large",
        description="Embeddings deployment name",
    )
    azure_openai_api_version: str = Field(
        default="2024-02-15-preview",
        description="API version",
    )

    # Token budget: per-tenant monthly limit (prompt + completion)
    token_budget_monthly_limit: int = Field(
        default=500_000,
        ge=0,
        description="Monthly token budget per tenant (prompt + completion); 0 = no limit",
    )

    # Audit: retention (compliance)
    audit_retention_days: int = Field(
        default=365,
        ge=0,
        le=365 * 10,
        description="Delete audit logs older than this many days (retention policy); 0 = keep forever (no deletion)",
    )

    # Error monitoring & tracing (compliance)
    sentry_dsn: str | None = Field(
        default=None,
        description="Sentry DSN for error monitoring; if empty, Sentry is disabled",
    )
    sentry_environment: str = Field(
        default="development",
        description="Sentry environment (e.g. development, staging, production)",
    )
    sentry_traces_sample_rate: float = Field(
        default=0.1,
        ge=0.0,
        le=1.0,
        description="Fraction of transactions sent to Sentry for performance (0 = off, 1 = all)",
    )
    otel_enabled: bool = Field(
        default=False,
        description="Enable OpenTelemetry tracing (set True when OTEL_EXPORTER_OTLP_ENDPOINT or similar is set)",
    )
    otel_service_name: str = Field(
        default="lomex-api",
        description="OpenTelemetry service name",
    )

    # Rate limiting & brute-force protection (compliance: access control)
    rate_limit_api_requests_per_minute: int = Field(
        default=100,
        ge=0,
        description="Global API rate limit: max requests per minute per IP; 0 = disabled",
    )
    rate_limit_login_attempts: int = Field(
        default=5,
        ge=1,
        description="Login brute-force: max attempts per window per IP",
    )
    rate_limit_login_window_seconds: int = Field(
        default=900,
        ge=60,
        description="Login rate limit window in seconds (default 15 min)",
    )

    @property
    def is_production(self) -> bool:
        return self.node_env.lower() == "production"


@lru_cache
def get_settings() -> Settings:
    return Settings()
