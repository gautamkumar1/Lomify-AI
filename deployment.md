# Deployment (Azure Container Apps) — Lomex Core Platform

This document describes how we build and deploy **backend** + **frontend** to **Azure Container Apps** using **Azure Container Registry (ACR)** cloud builds, and how we manage environment variables.

## Architecture (high level)

- **Frontend**: Next.js app running in Azure Container Apps (`lomex-frontend-prod`)
- **Backend**: FastAPI app running in Azure Container Apps (`lomex-api-prod`)
- **Registry**: Azure Container Registry (`lomexcontainerregistry`)
- **RAG services**:
  - Azure OpenAI account: `LomexAIService` (deployments: `gpt-fast-chat`, `gpt-5-mini`, `text-embedding-3-large`)
  - Azure AI Search service: `lomex-rag-search` (index: `lomex-docs`)

## Prerequisites

- Azure CLI logged in:

```bash
az login
az account show
```

- Set these values (adjust if your names differ):

```bash
export RG="LomexAI"
export LOCATION="swedencentral"
export ACR_NAME="lomexcontainerregistry"
export ACR_LOGIN_SERVER="lomexcontainerregistry-f2a5h7hcd5anbcen.azurecr.io"
export BACKEND_APP="lomex-api-prod"
export FRONTEND_APP="lomex-frontend-prod"
```

## Environment variables

### Backend (`lomex-api-prod`)

Backend env vars are set on the Container App (not committed). The key ones:

- **Core**: `PORT=5000`, `NODE_ENV=production`
- **DB/Redis**:
  - `DATABASE_URL=postgresql+asyncpg://...`
  - `REDIS_URL=redis://...` (use `rediss://` for Azure Cache for Redis TLS)
- **Azure OpenAI**:
  - `AZURE_OPENAI_ENDPOINT=https://<resource>.openai.azure.com/`
  - `AZURE_OPENAI_API_KEY=...`
  - **Model routing** (recommended):
    - `AZURE_OPENAI_FAST_DEPLOYMENT=gpt-fast-chat`
    - `AZURE_OPENAI_HEAVY_DEPLOYMENT=gpt-5-mini`
  - Back-compat default: `AZURE_OPENAI_DEPLOYMENT=gpt-5-mini` (fallback if fast/heavy not set)
  - `AZURE_OPENAI_API_VERSION=...`
  - `AZURE_OPENAI_EMBEDDING_DEPLOYMENT=text-embedding-3-large`
- **Azure Search**:
  - `AZURE_SEARCH_ENDPOINT=https://<name>.search.windows.net`
  - `AZURE_SEARCH_API_KEY=...`
  - `AZURE_SEARCH_INDEX_NAME=lomex-docs`
  - `AZURE_SEARCH_INDEXER_NAME=lomex-docs-indexer`
- **Azure Storage**:
  - `AZURE_STORAGE_CONNECTION_STRING=...`
  - `AZURE_STORAGE_CONTAINER_DOCUMENTS=documents`
- **CORS**:
  - `CORS_ORIGINS=https://<frontend-fqdn>,http://localhost:8229,http://127.0.0.1:8229`

View backend env vars:

```bash
az containerapp show -g "$RG" -n "$BACKEND_APP" \
  --query "properties.template.containers[0].env" -o table
```

Set/update backend env vars:

```bash
az containerapp update -g "$RG" -n "$BACKEND_APP" \
  --set-env-vars \
  NODE_ENV=production \
  PORT=5000 \
  DATABASE_URL="postgresql+asyncpg://..." \
  REDIS_URL="redis://.../0" \
  AZURE_OPENAI_ENDPOINT="https://<resource>.openai.azure.com/" \
  AZURE_OPENAI_API_KEY="..." \
  AZURE_OPENAI_FAST_DEPLOYMENT="gpt-fast-chat" \
  AZURE_OPENAI_HEAVY_DEPLOYMENT="gpt-5-mini" \
  AZURE_OPENAI_DEPLOYMENT="gpt-5-mini" \
  AZURE_OPENAI_API_VERSION="2024-02-15-preview" \
  AZURE_OPENAI_EMBEDDING_DEPLOYMENT="text-embedding-3-large" \
  AZURE_SEARCH_ENDPOINT="https://<name>.search.windows.net" \
  AZURE_SEARCH_API_KEY="..." \
  AZURE_SEARCH_INDEX_NAME="lomex-docs" \
  AZURE_SEARCH_INDEXER_NAME="lomex-docs-indexer" \
  AZURE_STORAGE_CONNECTION_STRING="..." \
  AZURE_STORAGE_CONTAINER_DOCUMENTS="documents" \
  CORS_ORIGINS="https://<frontend-fqdn>,http://localhost:8229,http://127.0.0.1:8229"
```

### Frontend (`lomex-frontend-prod`)

Frontend runtime env vars:

- `NODE_ENV=production`
- `PORT=3000`
- `NEXT_PUBLIC_API_URL=https://<backend-fqdn>` (do **not** include `/api/v1`; app normalizes it)

View frontend env vars:

```bash
az containerapp show -g "$RG" -n "$FRONTEND_APP" \
  --query "properties.template.containers[0].env" -o table
```

Set/update frontend env vars:

```bash
az containerapp update -g "$RG" -n "$FRONTEND_APP" \
  --set-env-vars \
  NODE_ENV=production \
  PORT=3000 \
  NEXT_PUBLIC_API_URL="https://<backend-fqdn>"
```

## Build + deploy (ACR cloud build → Container Apps)

### Backend

From repo root, build the backend image using ACR cloud build, then update the backend Container App.

```bash
cd backend
TAG="backend-$(date +%Y%m%d-%H%M%S)"

az acr build -r "$ACR_NAME" -t "lomex-backend:$TAG" .

az containerapp update -g "$RG" -n "$BACKEND_APP" \
  --image "$ACR_LOGIN_SERVER/lomex-backend:$TAG"
```

### Frontend

```bash
cd frontend
TAG="frontend-$(date +%Y%m%d-%H%M%S)"

az acr build -r "$ACR_NAME" -t "lomex-frontend:$TAG" .

az containerapp update -g "$RG" -n "$FRONTEND_APP" \
  --image "$ACR_LOGIN_SERVER/lomex-frontend:$TAG"
```

## Verification / smoke tests

### Check active revision + image

```bash
az containerapp show -g "$RG" -n "$BACKEND_APP" \
  --query "{revision:properties.latestRevisionName,image:properties.template.containers[0].image,fqdn:properties.configuration.ingress.fqdn}" -o json

az containerapp show -g "$RG" -n "$FRONTEND_APP" \
  --query "{revision:properties.latestRevisionName,image:properties.template.containers[0].image,fqdn:properties.configuration.ingress.fqdn}" -o json
```

### Backend HTTP checks

```bash
API_FQDN="$(az containerapp show -g "$RG" -n "$BACKEND_APP" --query properties.configuration.ingress.fqdn -o tsv)"
curl -sS -o /dev/null -w "openapi=%{http_code}\n" "https://$API_FQDN/openapi.json"
```

### Frontend HTTP check

```bash
FE_FQDN="$(az containerapp show -g "$RG" -n "$FRONTEND_APP" --query properties.configuration.ingress.fqdn -o tsv)"
curl -sS -o /dev/null -w "frontend_root=%{http_code}\n" "https://$FE_FQDN/"
```

### Logs (when debugging)

```bash
az containerapp logs show -g "$RG" -n "$BACKEND_APP" --tail 200
az containerapp logs show -g "$RG" -n "$FRONTEND_APP" --tail 200
```

## Azure services status (RAG)

### Azure AI Search (SKU/replicas)

```bash
az search service show -g "$RG" -n "lomex-rag-search" \
  --query "{sku:sku.name,replicaCount:replicaCount,partitionCount:partitionCount,publicNetworkAccess:publicNetworkAccess}" -o json
```

### Azure OpenAI deployments

```bash
az cognitiveservices account deployment list -g "$RG" -n "lomexaiservice" \
  --query "[].{name:name,model:properties.model.name,version:properties.model.version}" -o table
```

## Notes / conventions

- **Image tags**: always deploy a unique tag (timestamp-based). Avoid using `latest` for production rollouts.\n+- **Secrets**: never commit secrets into git. Prefer Container App secrets/Key Vault integration.\n+- **Streaming chat**: UI uses SSE (`/api/v1/chat/stream`) so tokens should display as they arrive.\n+- **API base URL**: set `NEXT_PUBLIC_API_URL` to the backend host only; the frontend normalizes `/api/v1` automatically.\n+
