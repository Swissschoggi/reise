from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import TimestampSchema


class AccommodationCreate(BaseModel):
    name: str
    address: str | None = None
    check_in: date | None = None
    check_out: date | None = None
    price: float | None = None
    currency: str = "CHF"
    rating: int | None = Field(None, ge=1, le=5)
    notes: str | None = None
    booking_url: str | None = None
    booking_ref: str | None = None
    lat: float | None = None
    lng: float | None = None
    place_id: UUID
    trip_id: UUID | None = None


class AccommodationUpdate(BaseModel):
    name: str | None = None
    address: str | None = None
    check_in: date | None = None
    check_out: date | None = None
    price: float | None = None
    currency: str | None = None
    rating: int | None = Field(None, ge=1, le=5)
    notes: str | None = None
    booking_url: str | None = None
    booking_ref: str | None = None
    lat: float | None = None
    lng: float | None = None


class AccommodationRead(TimestampSchema):
    id: UUID
    name: str
    address: str | None = None
    check_in: date | None = None
    check_out: date | None = None
    price: float | None = None
    currency: str
    rating: int | None = None
    notes: str | None = None
    booking_url: str | None = None
    booking_ref: str | None = None
    lat: float | None = None
    lng: float | None = None
    place_id: UUID
    trip_id: UUID | None = None

    model_config = ConfigDict(from_attributes=True)
