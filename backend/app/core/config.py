from functools import lru_cache
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env-docker",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # App
    port: int = Field(default=5000, description="Application port")
    node_env: str = Field(default="development", alias="NODE_ENV")
    app_debug: bool = Field(default=False, description="Debug mode (env: APP_DEBUG)")
    cors_origins: str = Field(
        default="http://localhost:8229,http://127.0.0.1:8229,http://116.202.210.102:20155,http://localhost:20155,",
        description="Comma-separated CORS allowed origins (e.g. frontend URL when deployed)",
    )

    # Database — DATABASE_URL or build from DB_HOST, DB_PORT, DB_NAME, DB_USER, DB_PASSWORD
    database_url: str | None = Field(default=None, description="PostgreSQL connection URL (preferred)")
    db_host: str = Field(default="localhost", description="DB host (used if DATABASE_URL not set)")
    db_port: int = Field(default=5432, description="DB port")
    db_name: str = Field(default="lomex_ai", description="DB name")
    db_user: str = Field(default="lomexai", description="DB user")
    db_password: str = Field(default="", description="DB password")

    @property
    def resolved_database_url(self) -> str:
        if self.database_url:
            return self.database_url
        return (
            f"postgresql+asyncpg://{self.db_user}:{self.db_password}@{self.db_host}:{self.db_port}/{self.db_name}"
        )
    skip_db_create_all: bool = Field(
        default=False,
        description="If True, do not run Base.metadata.create_all at startup (use Alembic migrations only; set for Azure/managed DB)",
    )

    # Redis — REDIS_URL (full URL with rediss:// and password) overrides host/port/db
    redis_url_override: str | None = Field(
        default=None,
        alias="REDIS_URL",
        description="Full Redis URL (e.g. rediss://:password@host:6380/0 for Azure); overrides host/port/db",
    )
    redis_host: str = Field(default="localhost", description="Redis host")
    redis_port: int = Field(default=6379, description="Redis port")
    redis_db: int = Field(default=0, description="Redis DB number")

    @property
    def redis_url(self) -> str:
        if self.redis_url_override:
            return self.redis_url_override
        return f"redis://{self.redis_host}:{self.redis_port}/{self.redis_db}"

    @property
    def celery_broker_url(self) -> str:
        if self.celery_broker_url_override:
            return self.celery_broker_url_override
        url = self.redis_url
        if url.startswith("rediss://") and "ssl_cert_reqs" not in url:
            separator = "&" if "?" in url else "?"
            url = f"{url}{separator}ssl_cert_reqs=none"
        return url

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

    # Email (SendGrid; optional — dev uses console logging in send_email)
    sendgrid_api_key: str | None = Field(
        default=None,
        description="SendGrid API key; if unset, emails are logged to stdout only",
    )
    email_from_address: str = Field(
        default="noreply@example.com",
        description="From address for transactional email",
    )
    email_from_name: str = Field(
        default="Platform",
        description="From display name for transactional email",
    )
    frontend_url: str = Field(
        default="http://116.202.210.102:5003",
        description="Frontend base URL for invite and password-reset links",
    )
    celery_broker_url_override: str | None = Field(
        default=None,
        alias="CELERY_BROKER_URL",
        description="Explicit Celery broker URL; if unset, falls back to redis_url with SSL params",
    )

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
    # Backwards-compatible primary chat deployment name. In new setups, prefer
    # configuring azure_openai_fast_deployment / azure_openai_heavy_deployment.
    azure_openai_deployment: str = Field(default="gpt-4o-mini", description="Chat/completions deployment name")
    azure_openai_fast_deployment: str | None = Field(
        default=None,
        description="Fast, low-latency chat deployment (e.g. gpt-fast-chat / gpt-4o-mini). "
        "When set, ChatService will route simple queries here by default.",
    )
    azure_openai_heavy_deployment: str | None = Field(
        default=None,
        description="Heavier, higher-quality chat deployment (e.g. gpt-5-mini) used for complex/RAG-heavy queries.",
    )
    azure_openai_embedding_deployment: str = Field(
        default="text-embedding-3-large",
        description="Embeddings deployment name",
    )
    azure_openai_api_version: str = Field(
        default="2024-02-15-preview",
        description="API version",
    )
    azure_openai_transcription_deployment: str = Field(
        default="whisper",
        description="Azure OpenAI deployment name for audio transcription (whisper)",
    )
    azure_openai_max_tokens: int = Field(
        default=2048,
        ge=1,
        le=128000,
        description="Max completion tokens per chat request; caps response length and can reduce latency.",
    )
    rag_timeout_seconds: float = Field(
        default=0,
        ge=0,
        description="RAG retrieval timeout in seconds; 0 = no timeout. On timeout, proceed without document context.",
    )

    # Azure AI Search (RAG) — index name and endpoint/key for document search
    azure_search_endpoint: str = Field(
        default="",
        description="Azure AI Search endpoint URL (e.g. https://<name>.search.windows.net)",
    )
    azure_search_api_key: str = Field(default="", description="Azure AI Search primary admin key")
    azure_search_index_name: str = Field(
        default="lomex-docs",
        description="Azure AI Search index name (e.g. lomex-docs); must match index created in Azure",
    )

    # Brave Search
    brave_search_api_key: str = Field(
        default="",
        description="Brave Search API key for web search toggle feature",
    )
    brave_search_result_count: int = Field(
        default=10,
        ge=1,
        le=10,
        description="Number of Brave Search web results per query (Brave API max 10)",
    )
    brave_search_fetch_pages_count: int = Field(
        default=5,
        ge=1,
        le=10,
        description="How many top Brave results get full HTML fetch + text extraction",
    )
    brave_search_page_content_max_chars: int = Field(
        default=8000,
        ge=500,
        le=100_000,
        description="Max characters of plain text kept per fetched page (after HTML strip)",
    )
    chat_max_context_tokens: int = Field(
        default=16000,
        ge=2000,
        le=200_000,
        description="Approximate max input tokens for chat (system + RAG + web + history); increase when using large web page fetches",
    )

    chat_timezone: str = Field(
        default="Europe/Stockholm",
        description="IANA timezone for injected current date/time in chat (e.g. Europe/Stockholm, UTC).",
    )

    azure_search_indexer_name: str = Field(
        default="lomex-docs-indexer",
        description="Azure AI Search indexer name for on-demand run after upload (optional)",
    )

    # Azure Blob Storage — container for document uploads (indexer reads from here)
    azure_storage_connection_string: str = Field(
        default="",
        description="Azure Storage connection string (DefaultEndpointsProtocol=...;AccountName=...;AccountKey=...)",
    )
    azure_storage_container_documents: str = Field(
        default="documents",
        description="Blob container name for document uploads; must exist in storage account",
    )

    # Token budget: per-tenant monthly limit (prompt + completion)
    token_budget_monthly_limit: int = Field(
        default=500_000,
        ge=0,
        description="Monthly token budget per tenant (prompt + completion); 0 = no limit",
    )

    # LLM cost estimates (USD per 1k tokens) — admin usage reporting; env-overridable
    prompt_cost_per_1k_tokens: float = Field(
        default=0.00049,
        ge=0,
        description="PROMPT_COST_PER_1K_TOKENS — gpt-4.1-mini Regional Sweden Central input",
    )
    completion_cost_per_1k_tokens: float = Field(
        default=0.00194,
        ge=0,
        description="COMPLETION_COST_PER_1K_TOKENS — gpt-4.1-mini Regional Sweden Central output",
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
