from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import TimestampSchema


class TourUpdate(BaseModel):
    name: str | None = None
    tour_type: str | None = None
    tour_date: date | None = Field(None, alias="date")
    notes: str | None = None

    model_config = ConfigDict(populate_by_name=True)


class TourRead(TimestampSchema):
    id: UUID
    trip_id: UUID
    name: str
    tour_type: str
    tour_date: date | None = Field(None, alias="date")
    distance_km: float | None = None
    ascent_m: float | None = None
    descent_m: float | None = None
    duration_minutes: float | None = None
    point_count: int
    points: list | None = None
    notes: str | None = None
    file_key: str | None = None

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
