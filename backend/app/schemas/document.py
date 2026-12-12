from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.schemas.common import TimestampSchema


class DocumentUpdate(BaseModel):
    title: str | None = None
    category: str | None = None
    day: date | None = None


class DocumentRead(TimestampSchema):
    id: UUID
    trip_id: UUID
    filename: str
    file_key: str
    file_size: int | None = None
    mimetype: str | None = None
    title: str | None = None
    category: str
    day: date | None = None

    model_config = ConfigDict(from_attributes=True)
