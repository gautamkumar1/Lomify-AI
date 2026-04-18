"""Landing page CMS API.

Public:  GET  /cms/content          — fetch all content (no auth required)
Admin:   GET  /cms/content/sections — list available sections
Admin:   PUT  /cms/content/{section}/{key} — update a single field
Admin:   POST /cms/content/bulk     — update multiple fields at once
"""

from typing import Any

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import CurrentSuperuser
from app.core.dependencies import get_db
from app.infrastructure.database.models.landing_content_model import LandingContentModel

router = APIRouter(prefix="/cms", tags=["cms"])


# ---------------------------------------------------------------------------
# Pydantic schemas
# ---------------------------------------------------------------------------

class ContentItem(BaseModel):
    section: str
    key: str
    en: str
    sv: str
    field_type: str


class ContentMap(BaseModel):
    content: dict[str, dict[str, dict[str, str]]]


class UpdateFieldBody(BaseModel):
    en: str
    sv: str


class BulkUpdateItem(BaseModel):
    section: str
    key: str
    en: str
    sv: str


class BulkUpdateBody(BaseModel):
    items: list[BulkUpdateItem]


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@router.get("/content", response_model=ContentMap)
async def get_all_content(db: AsyncSession = Depends(get_db)) -> Any:
    """Public endpoint — returns all landing page content grouped by section."""
    result = await db.execute(
        select(LandingContentModel).order_by(
            LandingContentModel.section, LandingContentModel.key
        )
    )
    rows = result.scalars().all()

    content: dict[str, dict[str, dict[str, str]]] = {}
    for row in rows:
        if row.section not in content:
            content[row.section] = {}
        content[row.section][row.key] = {
            "en": row.en,
            "sv": row.sv,
            "field_type": row.field_type,
        }

    return {"content": content}


@router.get("/content/sections")
async def list_sections(
    _superuser: CurrentSuperuser,
    db: AsyncSession = Depends(get_db),
) -> Any:
    """Admin — list all distinct sections."""
    result = await db.execute(
        select(LandingContentModel.section).distinct().order_by(LandingContentModel.section)
    )
    sections = [row[0] for row in result.all()]
    return {"sections": sections}


@router.put("/content/{section}/{key}", response_model=ContentItem)
async def update_field(
    section: str,
    key: str,
    body: UpdateFieldBody,
    _superuser: CurrentSuperuser,
    db: AsyncSession = Depends(get_db),
) -> Any:
    """Admin — update a single content field."""
    result = await db.execute(
        select(LandingContentModel).where(
            LandingContentModel.section == section,
            LandingContentModel.key == key,
        )
    )
    row = result.scalar_one_or_none()

    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Content key '{section}/{key}' not found.",
        )

    row.en = body.en
    row.sv = body.sv
    await db.commit()
    await db.refresh(row)

    return ContentItem(
        section=row.section,
        key=row.key,
        en=row.en,
        sv=row.sv,
        field_type=row.field_type,
    )


@router.post("/content/bulk")
async def bulk_update(
    body: BulkUpdateBody,
    _superuser: CurrentSuperuser,
    db: AsyncSession = Depends(get_db),
) -> Any:
    """Admin — update multiple fields in one request (used by section save buttons)."""
    updated = 0
    errors = []

    for item in body.items:
        result = await db.execute(
            select(LandingContentModel).where(
                LandingContentModel.section == item.section,
                LandingContentModel.key == item.key,
            )
        )
        row = result.scalar_one_or_none()
        if row is None:
            errors.append(f"{item.section}/{item.key} not found")
            continue
        row.en = item.en
        row.sv = item.sv
        updated += 1

    await db.commit()

    return {"updated": updated, "errors": errors}
