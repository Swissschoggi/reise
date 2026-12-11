from datetime import date, time
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import TimestampSchema


class ActivityCreate(BaseModel):
    activity_type: str
    name: str
    activity_date: date | None = Field(None, alias="date")
    duration_minutes: float | None = None
    distance_km: float | None = None
    elevation_gain: float | None = None
    notes: str | None = None
    stats: dict | None = None
    start_time: time | None = None
    end_time: time | None = None
    calories: int | None = None
    place_id: UUID
    trip_id: UUID | None = None

    model_config = ConfigDict(populate_by_name=True)


class ActivityUpdate(BaseModel):
    activity_type: str | None = None
    name: str | None = None
    activity_date: date | None = Field(None, alias="date")
    duration_minutes: float | None = None
    distance_km: float | None = None
    elevation_gain: float | None = None
    notes: str | None = None
    stats: dict | None = None
    start_time: time | None = None
    end_time: time | None = None
    calories: int | None = None

    model_config = ConfigDict(populate_by_name=True)


class ActivityRead(TimestampSchema):
    id: UUID
    activity_type: str
    name: str
    activity_date: date | None = Field(None, alias="date")
    duration_minutes: float | None = None
    distance_km: float | None = None
    elevation_gain: float | None = None
    notes: str | None = None
    stats: dict | None = None
    start_time: time | None = None
    end_time: time | None = None
    calories: int | None = None
    place_id: UUID
    trip_id: UUID | None = None

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
