from __future__ import annotations

from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.schemas.common import TimestampSchema


class ActivityCreate(BaseModel):
    activity_type: str
    name: str
    date: date | None = None
    duration_minutes: float | None = None
    distance_km: float | None = None
    elevation_gain: float | None = None
    notes: str | None = None
    stats: dict | None = None
    place_id: UUID
    trip_id: UUID | None = None


class ActivityUpdate(BaseModel):
    activity_type: str | None = None
    name: str | None = None
    date: date | None = None
    duration_minutes: float | None = None
    distance_km: float | None = None
    elevation_gain: float | None = None
    notes: str | None = None
    stats: dict | None = None


class ActivityRead(TimestampSchema):
    id: UUID
    activity_type: str
    name: str
    date: date | None = None
    duration_minutes: float | None = None
    distance_km: float | None = None
    elevation_gain: float | None = None
    notes: str | None = None
    stats: dict | None = None
    place_id: UUID
    trip_id: UUID | None = None

    model_config = ConfigDict(from_attributes=True)
