from datetime import date, time
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.schemas.common import TimestampSchema


class ItineraryItemCreate(BaseModel):
    trip_id: UUID
    day: date | None = None
    title: str
    item_type: str = "place"
    place_id: UUID | None = None
    start_time: time | None = None
    notes: str | None = None
    lat: float | None = None
    lng: float | None = None


class ItineraryItemUpdate(BaseModel):
    day: date | None = None
    title: str | None = None
    item_type: str | None = None
    place_id: UUID | None = None
    start_time: time | None = None
    notes: str | None = None
    lat: float | None = None
    lng: float | None = None
    position: int | None = None


class ItineraryReorderEntry(BaseModel):
    id: UUID
    day: date | None = None
    position: int


class ItineraryReorder(BaseModel):
    items: list[ItineraryReorderEntry]


class ItineraryAutoSort(BaseModel):
    trip_id: UUID
    day: date | None = None


class ItineraryItemRead(TimestampSchema):
    id: UUID
    trip_id: UUID
    day: date | None = None
    title: str
    item_type: str
    place_id: UUID | None = None
    start_time: time | None = None
    notes: str | None = None
    lat: float | None = None
    lng: float | None = None
    position: int

    model_config = ConfigDict(from_attributes=True)
