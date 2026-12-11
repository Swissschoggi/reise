from datetime import date
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import TimestampSchema


class PackingItemCreate(BaseModel):
    trip_id: UUID
    name: str
    category: str = "General"
    quantity: int = 1
    is_packed: bool = False
    assignee: str | None = None
    notes: str | None = None


class PackingItemUpdate(BaseModel):
    name: str | None = None
    category: str | None = None
    quantity: int | None = None
    is_packed: bool | None = None
    assignee: str | None = None
    notes: str | None = None
    position: int | None = None


class PackingItemRead(TimestampSchema):
    id: UUID
    trip_id: UUID
    name: str
    category: str
    quantity: int
    is_packed: bool
    assignee: str | None = None
    notes: str | None = None
    position: int

    model_config = ConfigDict(from_attributes=True)


class TodoCreate(BaseModel):
    trip_id: UUID
    title: str
    notes: str | None = None
    due_date: date | None = None
    priority: int = Field(3, ge=1, le=5)
    is_done: bool = False
    assignee: str | None = None


class TodoUpdate(BaseModel):
    title: str | None = None
    notes: str | None = None
    due_date: date | None = None
    priority: int | None = Field(None, ge=1, le=5)
    is_done: bool | None = None
    assignee: str | None = None


class TodoRead(TimestampSchema):
    id: UUID
    trip_id: UUID
    title: str
    notes: str | None = None
    due_date: date | None = None
    priority: int
    is_done: bool
    assignee: str | None = None

    model_config = ConfigDict(from_attributes=True)
