from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.schemas.common import TimestampSchema


class GearItemCreate(BaseModel):
    name: str
    brand: str | None = None
    model: str | None = None
    notes: str | None = None


class GearItemUpdate(BaseModel):
    name: str | None = None
    brand: str | None = None
    model: str | None = None
    notes: str | None = None


class GearItemRead(TimestampSchema):
    id: UUID
    name: str
    brand: str | None = None
    model: str | None = None
    notes: str | None = None

    model_config = ConfigDict(from_attributes=True)
