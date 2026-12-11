from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.schemas.common import TimestampSchema


class ParticipantCreate(BaseModel):
    trip_id: UUID
    name: str


class ParticipantRead(TimestampSchema):
    id: UUID
    trip_id: UUID
    name: str

    model_config = ConfigDict(from_attributes=True)


class ParticipantBalance(BaseModel):
    participant_id: UUID
    name: str
    paid: float
    owed: float
    balance: float


class Settlement(BaseModel):
    from_participant_id: UUID
    from_name: str
    to_participant_id: UUID
    to_name: str
    amount: float


class CostSummary(BaseModel):
    currency: str
    total: float
    participants: list[ParticipantBalance]
    settlements: list[Settlement]
