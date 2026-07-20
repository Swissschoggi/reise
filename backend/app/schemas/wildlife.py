from __future__ import annotations

from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.schemas.common import TimestampSchema


class WildlifeSightingCreate(BaseModel):
    species: str
    count: int | None = None
    notes: str | None = None
    date: date | None = None
    place_id: UUID
    trip_id: UUID | None = None


class WildlifeSightingUpdate(BaseModel):
    species: str | None = None
    count: int | None = None
    notes: str | None = None
    date: date | None = None


class WildlifeSightingRead(TimestampSchema):
    id: UUID
    species: str
    count: int | None = None
    notes: str | None = None
    date: date | None = None
    place_id: UUID
    trip_id: UUID | None = None

    model_config = ConfigDict(from_attributes=True)
