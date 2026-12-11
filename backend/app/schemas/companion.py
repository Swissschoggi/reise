from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.schemas.common import TimestampSchema


class CompanionCreate(BaseModel):
    name: str
    relation: str | None = None
    contact: str | None = None
    email: str | None = None
    phone: str | None = None
    notes: str | None = None
    place_id: UUID


class CompanionUpdate(BaseModel):
    name: str | None = None
    relation: str | None = None
    contact: str | None = None
    email: str | None = None
    phone: str | None = None
    notes: str | None = None


class CompanionRead(TimestampSchema):
    id: UUID
    name: str
    relation: str | None = None
    contact: str | None = None
    email: str | None = None
    phone: str | None = None
    notes: str | None = None
    place_id: UUID

    model_config = ConfigDict(from_attributes=True)
