from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import TimestampSchema


class WildlifeSightingCreate(BaseModel):
    species: str
    count: int | None = None
    notes: str | None = None
    sighting_date: date | None = Field(None, alias="date")
    habitat: str | None = None
    photo_key: str | None = None
    place_id: UUID
    trip_id: UUID | None = None

    model_config = ConfigDict(populate_by_name=True)


class WildlifeSightingUpdate(BaseModel):
    species: str | None = None
    count: int | None = None
    notes: str | None = None
    sighting_date: date | None = Field(None, alias="date")
    habitat: str | None = None
    photo_key: str | None = None

    model_config = ConfigDict(populate_by_name=True)


class WildlifeSightingRead(TimestampSchema):
    id: UUID
    species: str
    count: int | None = None
    notes: str | None = None
    sighting_date: date | None = Field(None, alias="date")
    habitat: str | None = None
    photo_key: str | None = None
    place_id: UUID
    trip_id: UUID | None = None

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
