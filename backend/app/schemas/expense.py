from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import TimestampSchema


class ExpenseCreate(BaseModel):
    amount: float
    currency: str = "CHF"
    category: str | None = None
    description: str | None = None
    expense_date: date | None = Field(None, alias="date")
    paid_by: str | None = None
    place_id: UUID
    trip_id: UUID | None = None

    model_config = ConfigDict(populate_by_name=True)


class ExpenseUpdate(BaseModel):
    amount: float | None = None
    currency: str | None = None
    category: str | None = None
    description: str | None = None
    expense_date: date | None = Field(None, alias="date")
    paid_by: str | None = None

    model_config = ConfigDict(populate_by_name=True)


class ExpenseRead(TimestampSchema):
    id: UUID
    amount: float
    currency: str
    category: str | None = None
    description: str | None = None
    expense_date: date | None = Field(None, alias="date")
    paid_by: str | None = None
    place_id: UUID
    trip_id: UUID | None = None

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
