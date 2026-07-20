from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.schemas.common import TimestampSchema


class TripCreate(BaseModel):
    title: str
    notes: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    place_id: UUID


class TripUpdate(BaseModel):
    title: str | None = None
    notes: str | None = None
    start_date: date | None = None
    end_date: date | None = None


class TripRead(TimestampSchema):
    id: UUID
    title: str
    notes: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    place_id: UUID

    model_config = ConfigDict(from_attributes=True)


class TripSummary(BaseModel):
    id: UUID
    title: str
    start_date: date | None = None
    end_date: date | None = None

    model_config = ConfigDict(from_attributes=True)
