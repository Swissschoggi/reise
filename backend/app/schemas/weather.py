from __future__ import annotations

from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.schemas.common import TimestampSchema


class WeatherRecordCreate(BaseModel):
    date: date
    temp_high: float | None = None
    temp_low: float | None = None
    condition: str | None = None
    data: dict | None = None
    place_id: UUID


class WeatherRecordUpdate(BaseModel):
    date: date | None = None
    temp_high: float | None = None
    temp_low: float | None = None
    condition: str | None = None
    data: dict | None = None


class WeatherRecordRead(TimestampSchema):
    id: UUID
    date: date
    temp_high: float | None = None
    temp_low: float | None = None
    condition: str | None = None
    data: dict | None = None
    place_id: UUID

    model_config = ConfigDict(from_attributes=True)
