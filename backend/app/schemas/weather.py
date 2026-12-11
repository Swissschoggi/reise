from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import TimestampSchema


class WeatherRecordCreate(BaseModel):
    record_date: date = Field(alias="date")
    temp_high: float | None = None
    temp_low: float | None = None
    condition: str | None = None
    data: dict | None = None
    humidity: int | None = None
    wind_speed: float | None = None
    feels_like: float | None = None
    place_id: UUID

    model_config = ConfigDict(populate_by_name=True)


class WeatherRecordUpdate(BaseModel):
    record_date: date | None = Field(None, alias="date")
    temp_high: float | None = None
    temp_low: float | None = None
    condition: str | None = None
    data: dict | None = None
    humidity: int | None = None
    wind_speed: float | None = None
    feels_like: float | None = None

    model_config = ConfigDict(populate_by_name=True)


class WeatherRecordRead(TimestampSchema):
    id: UUID
    record_date: date = Field(alias="date")
    temp_high: float | None = None
    temp_low: float | None = None
    condition: str | None = None
    data: dict | None = None
    humidity: int | None = None
    wind_speed: float | None = None
    feels_like: float | None = None
    place_id: UUID

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
