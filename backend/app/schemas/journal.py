from __future__ import annotations

from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.schemas.common import TimestampSchema


class JournalEntryCreate(BaseModel):
    title: str
    content: str
    date: date | None = None
    place_id: UUID
    trip_id: UUID | None = None


class JournalEntryUpdate(BaseModel):
    title: str | None = None
    content: str | None = None
    date: date | None = None


class JournalEntryRead(TimestampSchema):
    id: UUID
    title: str
    content: str
    date: date | None = None
    place_id: UUID
    trip_id: UUID | None = None

    model_config = ConfigDict(from_attributes=True)
