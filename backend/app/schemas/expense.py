from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import TimestampSchema


class SplitEntry(BaseModel):
    participant_id: UUID
    amount: float


class ExpenseSplitRead(BaseModel):
    id: UUID
    participant_id: UUID
    amount: float

    model_config = ConfigDict(from_attributes=True)


class ExpenseCreate(BaseModel):
    amount: float
    currency: str = "CHF"
    category: str | None = None
    description: str | None = None
    expense_date: date | None = Field(None, alias="date")
    paid_by: str | None = None
    place_id: UUID | None = None
    trip_id: UUID | None = None
    shares: list[SplitEntry] = []
    payments: list[SplitEntry] = []

    model_config = ConfigDict(populate_by_name=True)


class ExpenseUpdate(BaseModel):
    amount: float | None = None
    currency: str | None = None
    category: str | None = None
    description: str | None = None
    expense_date: date | None = Field(None, alias="date")
    paid_by: str | None = None
    shares: list[SplitEntry] | None = None
    payments: list[SplitEntry] | None = None

    model_config = ConfigDict(populate_by_name=True)


class ExpenseRead(TimestampSchema):
    id: UUID
    amount: float
    currency: str
    category: str | None = None
    description: str | None = None
    expense_date: date | None = Field(None, alias="date")
    paid_by: str | None = None
    place_id: UUID | None = None
    trip_id: UUID | None = None
    shares: list[ExpenseSplitRead] = []
    payments: list[ExpenseSplitRead] = []

    model_config = ConfigDict(from_attributes=True, populate_by_name=True)
