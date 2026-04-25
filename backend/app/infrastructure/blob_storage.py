"""Azure Blob Storage for document uploads. Indexer reads from the same container."""
from __future__ import annotations

import logging
import urllib.parse
from datetime import datetime, timedelta, timezone

from uuid import UUID

from azure.storage.blob import (
    BlobSasPermissions,
    BlobServiceClient,
    ContentSettings,
    generate_blob_sas,
)

from app.core.config import get_settings

logger = logging.getLogger(__name__)


def _get_client() -> BlobServiceClient:
    settings = get_settings()
    if not settings.azure_storage_connection_string:
        raise ValueError("AZURE_STORAGE_CONNECTION_STRING is not set")
    return BlobServiceClient.from_connection_string(settings.azure_storage_connection_string)


def upload_document(
    tenant_id: UUID,
    document_id: UUID,
    filename: str,
    content: bytes,
    content_type: str,
) -> str:
    """
    Upload document to Blob; set metadata for indexer (tenant_id, document_id, file_name).
    Path: {container}/{tenant_id}/{document_id}/{filename}.
    Returns blob path (blob name) for storing in documents.blob_path.
    """
    settings = get_settings()
    container_name = settings.azure_storage_container_documents
    safe_filename = urllib.parse.quote(filename)
    blob_name = f"{tenant_id}/{document_id}/{safe_filename}"

    client = _get_client()
    container = client.get_container_client(container_name)
    try:
        container.get_container_properties()
    except Exception:
        container.create_container()
        logger.info("Created blob container: %s", container_name)

    blob = container.get_blob_client(blob_name)
    blob.upload_blob(
        content,
        overwrite=True,
        metadata={
            "tenant_id": str(tenant_id),
            "document_id": str(document_id),
            "file_name": safe_filename,
        },
        content_settings=ContentSettings(content_type=content_type),
    )
    return blob_name


def delete_document(blob_path: str) -> None:
    """Delete blob by path (the blob name returned from upload_document)."""
    settings = get_settings()
    container_name = settings.azure_storage_container_documents
    client = _get_client()
    container = client.get_container_client(container_name)
    blob = container.get_blob_client(blob_path)
    blob.delete_blob()


def upload_audio(
    tenant_id: UUID,
    document_id: UUID,
    filename: str,
    content: bytes,
    content_type: str,
) -> str:
    """
    Upload audio file to Blob under audio/ prefix.
    Path: {container}/audio/{tenant_id}/{document_id}/{filename}.
    Returns blob path for storing in documents.blob_path.
    """
    settings = get_settings()
    container_name = settings.azure_storage_container_documents
    safe_filename = urllib.parse.quote(filename)
    blob_name = f"audio/{tenant_id}/{document_id}/{safe_filename}"

    client = _get_client()
    container = client.get_container_client(container_name)
    try:
        container.get_container_properties()
    except Exception:
        container.create_container()
        logger.info("Created blob container: %s", container_name)

    blob = container.get_blob_client(blob_name)
    blob.upload_blob(
        content,
        overwrite=True,
        metadata={
            "tenant_id": str(tenant_id),
            "document_id": str(document_id),
            "file_name": safe_filename,
        },
        content_settings=ContentSettings(content_type=content_type),
    )
    return blob_name


def download_audio(blob_path: str) -> bytes:
    """Download audio blob by path and return raw bytes."""
    settings = get_settings()
    container_name = settings.azure_storage_container_documents
    client = _get_client()
    container = client.get_container_client(container_name)
    blob = container.get_blob_client(blob_path)
    return blob.download_blob().readall()


def download_document(blob_path: str) -> bytes:
    """Download document blob by path and return raw bytes."""
    settings = get_settings()
    container_name = settings.azure_storage_container_documents
    client = _get_client()
    container = client.get_container_client(container_name)
    blob = container.get_blob_client(blob_path)
    return blob.download_blob().readall()


def generate_sas_url(blob_path: str, expiry_minutes: int = 60) -> str:
    """Generate a read-only SAS URL for an existing blob path."""
    settings = get_settings()
    container_name = settings.azure_storage_container_documents
    client = _get_client()

    account_name = client.account_name
    credential = getattr(client, "credential", None)
    account_key = getattr(credential, "account_key", None)

    if not account_name or not account_key:
        raise ValueError("Storage account name/key could not be resolved from connection string")

    blob_client = client.get_blob_client(container=container_name, blob=blob_path)
    starts_on = datetime.now(timezone.utc)
    expires_on = starts_on + timedelta(minutes=expiry_minutes)

    sas_token = generate_blob_sas(
        account_name=account_name,
        container_name=container_name,
        blob_name=blob_path,
        account_key=account_key,
        permission=BlobSasPermissions(read=True),
        start=starts_on,
        expiry=expires_on,
    )
    return f"{blob_client.url}?{sas_token}"
