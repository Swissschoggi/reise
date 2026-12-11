from datetime import date, datetime
from uuid import UUID

from pydantic import BaseModel


class TimelineItem(BaseModel):
    type: str
    date: date | None
    title: str
    subtitle: str | None = None
    place_id: UUID
    place_name: str
    place_slug: str
    data: dict


class TimelineResponse(BaseModel):
    items: list[TimelineItem]
