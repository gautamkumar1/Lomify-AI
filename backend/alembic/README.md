# Alembic migrations

- **First time (fresh DB):** `alembic upgrade head` — creates pgvector extension, `tenants` and `users` tables, and indexes.
- **Existing DB** that already has tables (e.g. from `init_db()`): run once `alembic stamp 001_initial`, then use `alembic upgrade head` for new revisions.
- **New migrations:** `alembic revision -m "description"` then edit the new file in `versions/`.
- **Database URL** is taken from app config (`.env`); sync driver is used for migrations (postgresql, not asyncpg).
