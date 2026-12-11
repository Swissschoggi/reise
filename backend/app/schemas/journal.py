from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import TimestampSchema


class JournalEntryCreate(BaseModel):
    title: str
    content: str
    entry_date: date | None = Field(None, alias="date")
    mood: str | None = None
    place_id: UUID
    trip_id: UUID | None = None

    model_config = ConfigDict(populate_by_name=True)


class JournalEntryUpdate(BaseModel):
    title: str | None = None
    content: str | None = None
    entry_date: date | None = Field(None, alias="date")
    mood: str | None = None

    model_config = ConfigDict(populate_by_name=True)


class JournalEntryRead(TimestampSchema):
    id: UUID
    title: str
    content: str
    entry_date: date | None = Field(None, alias="date")
    mood: str | None = None
    place_id: UUID
    trip_id: UUID | None = None

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
