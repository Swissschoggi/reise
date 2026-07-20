from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.schemas.common import TimestampSchema


class ExpenseCreate(BaseModel):
    amount: float
    currency: str = "CHF"
    category: str | None = None
    description: str | None = None
    place_id: UUID
    trip_id: UUID | None = None


class ExpenseUpdate(BaseModel):
    amount: float | None = None
    currency: str | None = None
    category: str | None = None
    description: str | None = None


class ExpenseRead(TimestampSchema):
    id: UUID
    amount: float
    currency: str
    category: str | None = None
    description: str | None = None
    place_id: UUID
    trip_id: UUID | None = None

    model_config = ConfigDict(from_attributes=True)
