from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.schemas.common import TimestampSchema


class MediaItemRead(TimestampSchema):
    id: UUID
    media_type: str
    filename: str
    file_key: str
    file_size: int | None = None
    mimetype: str | None = None
    taken_at: date | None = None
    lat: float | None = None
    lng: float | None = None
    width: int | None = None
    height: int | None = None
    description: str | None = None
    is_favorite: bool = False
    place_id: UUID
    trip_id: UUID | None = None
    activity_id: UUID | None = None

    model_config = ConfigDict(from_attributes=True)


class MediaItemUpdate(BaseModel):
    description: str | None = None
    is_favorite: bool | None = None


class MediaItemCreate(BaseModel):
    media_type: str = "photo"
    filename: str
    file_key: str
    file_size: int | None = None
    mimetype: str | None = None
    taken_at: date | None = None
    width: int | None = None
    height: int | None = None
    description: str | None = None
    is_favorite: bool = False
    place_id: UUID
    trip_id: UUID | None = None
    activity_id: UUID | None = None
