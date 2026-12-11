from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.schemas.common import TimestampSchema


class BookingAttachmentRead(TimestampSchema):
    id: UUID
    filename: str
    file_key: str
    file_size: int | None = None
    mimetype: str | None = None

    model_config = ConfigDict(from_attributes=True)


class BookingCreate(BaseModel):
    trip_id: UUID
    booking_type: str = "other"
    title: str
    status: str = "confirmed"
    provider: str | None = None
    confirmation_code: str | None = None
    day: date | None = None
    starts_at: datetime | None = None
    ends_at: datetime | None = None
    from_location: str | None = None
    to_location: str | None = None
    location: str | None = None
    price: float | None = None
    currency: str = "CHF"
    travellers: int = 1
    notes: str | None = None


class BookingUpdate(BaseModel):
    booking_type: str | None = None
    title: str | None = None
    status: str | None = None
    provider: str | None = None
    confirmation_code: str | None = None
    day: date | None = None
    starts_at: datetime | None = None
    ends_at: datetime | None = None
    from_location: str | None = None
    to_location: str | None = None
    location: str | None = None
    price: float | None = None
    currency: str | None = None
    travellers: int | None = None
    notes: str | None = None


class BookingRead(TimestampSchema):
    id: UUID
    trip_id: UUID
    booking_type: str
    title: str
    status: str
    provider: str | None = None
    confirmation_code: str | None = None
    day: date | None = None
    starts_at: datetime | None = None
    ends_at: datetime | None = None
    from_location: str | None = None
    to_location: str | None = None
    location: str | None = None
    price: float | None = None
    currency: str
    travellers: int
    notes: str | None = None
    attachments: list[BookingAttachmentRead] = []

    model_config = ConfigDict(from_attributes=True)
