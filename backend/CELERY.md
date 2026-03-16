# Celery workers and scheduling

## Running workers

Start a worker (same image as the API):

```bash
celery -A workers.celery_app worker -l info
```

## Audit retention (scheduled)

The `run_audit_retention_task` deletes audit logs older than `AUDIT_RETENTION_DAYS`. It is scheduled via **Celery Beat**.

- **Option A — Beat in same process:**  
  `celery -A workers.celery_app worker -l info -B`  
  (runs the worker and the Beat scheduler in one process; schedule: every 24 hours)

- **Option B — External scheduler:**  
  Do not run Beat. Use Azure Function (timer), Logic App, or cron to call an HTTP endpoint that enqueues `run_audit_retention_task.delay()` (implement an admin-only or internal endpoint if needed).

The Beat schedule is defined in `workers/celery_app.py` under `app.conf.beat_schedule`.

## Document ingestion

Document ingestion (extract, chunk, embed) is **not** handled by Celery. Uploads go to Azure Blob; Azure AI Search indexer and skillset perform chunking and embedding. No `run_document_ingestion_task` is enqueued.
