from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import TimestampSchema


class GearItemCreate(BaseModel):
    name: str
    brand: str | None = None
    model: str | None = None
    category: str | None = None
    weight_grams: float | None = None
    price: float | None = None
    purchase_date: date | None = None
    is_packed: bool = False
    notes: str | None = None
    trip_id: UUID | None = None


class GearItemUpdate(BaseModel):
    name: str | None = None
    brand: str | None = None
    model: str | None = None
    category: str | None = None
    weight_grams: float | None = None
    price: float | None = None
    purchase_date: date | None = None
    is_packed: bool | None = None
    notes: str | None = None


class GearItemRead(TimestampSchema):
    id: UUID
    name: str
    brand: str | None = None
    model: str | None = None
    category: str | None = None
    weight_grams: float | None = None
    price: float | None = None
    purchase_date: date | None = None
    is_packed: bool
    notes: str | None = None
    trip_id: UUID | None = None

    model_config = ConfigDict(from_attributes=True)
