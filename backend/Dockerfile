# Lomex AI Backend — single image for API and Celery; suitable for Azure Container Apps / ACR
# FROM lomexcontainerregistry-f2a5h7hcd5anbcen.azurecr.io/python:3.12-slim
FROM python:3.12-slim

WORKDIR /app

# Install system deps for document parsing and PostgreSQL client
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir --default-timeout=600 -r requirements.txt

COPY . .

# Expose API port (Azure Container Apps uses this for ingress)
EXPOSE 5000

# Default: run API (overridden by celery in docker-compose / Container Apps)
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "5000"]
