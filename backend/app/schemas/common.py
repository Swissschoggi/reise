from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class HealthResponse(BaseModel):
    status: str = "ok"


class PaginationParams(BaseModel):
    page: int = 1
    page_size: int = 50


class PaginatedResponse(BaseModel):
    items: list
    total: int
    page: int
    page_size: int
    pages: int


class TimestampSchema(BaseModel):
    created_at: datetime
    updated_at: datetime | None = None


class UUIDBase(BaseModel):
    id: UUID

    model_config = ConfigDict(from_attributes=True)
