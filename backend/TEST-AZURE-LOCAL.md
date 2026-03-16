# Test backend locally with Azure (docker-compose.azurelocal.yml)

## Quick start

From the `backend` directory:

```bash
# 1. Build image (if not already built)
docker build -t lomex-backend:latest .

# 2. Start backend + Celery (uses .env-docker)
docker compose -f docker-compose.azurelocal.yml up -d

# 3. Check API
# Root: http://localhost:5030/
# Docs: http://localhost:5030/docs
# Health: http://localhost:5030/health
```

## Environment

- **`.env-docker`** is used (see `env_file` in `docker-compose.azurelocal.yml`).
- **`SKIP_DB_CREATE_ALL=true`** is set so the app does not run `Base.metadata.create_all` at startup. Schema must exist via Alembic migrations.

## Before first run (Azure PostgreSQL)

1. **Enable pgvector** on your Azure PostgreSQL server (if not already):
   - In Azure Portal: Azure Database for PostgreSQL → your server → Server parameters, or run in a query tool:
   - `CREATE EXTENSION IF NOT EXISTS vector;`
   - (Flexible Server supports pgvector; if you get "extension not available", enable it in Azure.)

2. **Run migrations** against the Azure DB (from host or one-off container):
   ```bash
   # From host (load .env-docker into shell first, or use a one-off container):
   docker run --rm --env-file .env-docker lomex-backend:latest alembic upgrade head
   ```
   If this fails with "vector extension not available", complete step 1 first.

## Redis

- Containers use **Azure Redis** via `REDIS_URL` in `.env-docker`.
- If Redis is unreachable (e.g. firewall), the app still starts but logs a warning; session/cache and Celery will not work until Redis is reachable.

## Useful commands

```bash
# Logs
docker logs lomex_ai_backend -f
docker logs lomex_ai_celery -f

# Stop
docker compose -f docker-compose.azurelocal.yml down
```
