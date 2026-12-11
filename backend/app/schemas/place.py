from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import TimestampSchema


class Point(BaseModel):
    lat: float = Field(..., ge=-90, le=90)
    lng: float = Field(..., ge=-180, le=180)


class PlaceCreate(BaseModel):
    name: str
    slug: str | None = None
    description: str | None = None
    lat: float
    lng: float
    elevation: float | None = None
    country: str | None = None
    region: str | None = None
    parent_id: UUID | None = None
    address: str | None = None
    timezone: str | None = None
    website: str | None = None
    phone: str | None = None
    tags: list[str] | None = None
    color: str | None = None


class PlaceUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    lat: float | None = None
    lng: float | None = None
    elevation: float | None = None
    country: str | None = None
    region: str | None = None
    address: str | None = None
    timezone: str | None = None
    website: str | None = None
    phone: str | None = None
    tags: list[str] | None = None
    color: str | None = None


class PlaceRead(TimestampSchema):
    id: UUID
    name: str
    slug: str
    description: str | None = None
    lat: float
    lng: float
    elevation: float | None = None
    country: str | None = None
    region: str | None = None
    is_public: bool
    parent_id: UUID | None = None
    children: list["PlaceRead"] | None = None
    address: str | None = None
    timezone: str | None = None
    website: str | None = None
    phone: str | None = None
    tags: list[str] | None = None
    color: str | None = None

    model_config = ConfigDict(from_attributes=True)


class PlaceSummary(BaseModel):
    id: UUID
    name: str
    slug: str
    lat: float
    lng: float
    country: str | None = None
    region: str | None = None
    color: str | None = None

    model_config = ConfigDict(from_attributes=True)
