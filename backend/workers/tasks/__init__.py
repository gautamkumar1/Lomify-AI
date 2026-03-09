"""Celery tasks for embeddings, document pipeline, transcription, and summarization."""

from workers.tasks.embedding_task import embed_texts_task
from workers.tasks.document_pipeline_task import run_document_ingestion_task
from workers.tasks.transcription_task import run_transcription_task
from workers.tasks.summarization_task import run_summarization_task

__all__ = [
    "embed_texts_task",
    "run_document_ingestion_task",
    "run_transcription_task",
    "run_summarization_task",
]
