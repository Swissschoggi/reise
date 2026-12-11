from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import TimestampSchema


class BucketListItemCreate(BaseModel):
    name: str
    reason: str | None = None
    priority: int = 3
    is_done: bool = False
    done_date: date | None = None
    place_id: UUID


class BucketListItemUpdate(BaseModel):
    name: str | None = None
    reason: str | None = None
    priority: int | None = Field(None, ge=1, le=5)
    is_done: bool | None = None
    done_date: date | None = None


class BucketListItemRead(TimestampSchema):
    id: UUID
    name: str
    reason: str | None = None
    priority: int
    is_done: bool
    done_date: date | None = None
    place_id: UUID

    model_config = ConfigDict(from_attributes=True)
