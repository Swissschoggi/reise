from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import TimestampSchema


class TripCreate(BaseModel):
    title: str
    notes: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    country: str | None = None
    place_id: UUID | None = None
    budget: float | None = None
    currency: str = "CHF"
    rating: int | None = Field(None, ge=1, le=5)


class TripUpdate(BaseModel):
    title: str | None = None
    notes: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    country: str | None = None
    budget: float | None = None
    currency: str | None = None
    rating: int | None = Field(None, ge=1, le=5)


class TripRead(TimestampSchema):
    id: UUID
    title: str
    notes: str | None = None
    start_date: date | None = None
    end_date: date | None = None
    country: str | None = None
    place_id: UUID | None = None
    budget: float | None = None
    currency: str = "CHF"
    rating: int | None = None
    share_token: str | None = None

    model_config = ConfigDict(from_attributes=True)


class TripSummary(BaseModel):
    id: UUID
    title: str
    start_date: date | None = None
    end_date: date | None = None
    country: str | None = None
    place_id: UUID | None = None

    model_config = ConfigDict(from_attributes=True)
