from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.cost import TripParticipant
from app.models.expense import Expense
from app.models.trip import Trip
from app.models.user import User
from app.schemas.cost import (
    CostSummary,
    ParticipantBalance,
    ParticipantCreate,
    ParticipantRead,
    Settlement,
)

router = APIRouter()

_CENT = Decimal("0.01")
_TOLERANCE = Decimal("0.005")


def _money(value: Decimal) -> float:
    return float(value.quantize(_CENT))


@router.get("/participants", response_model=list[ParticipantRead])
async def list_participants(
    trip_id: UUID = Query(...),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[TripParticipant]:
    result = await db.execute(
        select(TripParticipant)
        .where(TripParticipant.trip_id == trip_id)
        .order_by(TripParticipant.created_at)
    )
    return list(result.scalars().all())


@router.post("/participants", response_model=ParticipantRead, status_code=status.HTTP_201_CREATED)
async def create_participant(
    body: ParticipantCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> TripParticipant:
    name = body.name.strip()
    if not name:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Name is required")
    participant = TripParticipant(trip_id=body.trip_id, name=name)
    db.add(participant)
    await db.commit()
    await db.refresh(participant)
    return participant


@router.delete("/participants/{participant_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_participant(
    participant_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> None:
    result = await db.execute(select(TripParticipant).where(TripParticipant.id == participant_id))
    participant = result.scalar_one_or_none()
    if not participant:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Participant not found")
    await db.delete(participant)
    await db.commit()


async def build_cost_summary(db: AsyncSession, trip: Trip) -> CostSummary:
    participant_result = await db.execute(
        select(TripParticipant)
        .where(TripParticipant.trip_id == trip.id)
        .order_by(TripParticipant.created_at)
    )
    participants = list(participant_result.scalars().all())

    expense_result = await db.execute(
        select(Expense)
        .where(Expense.trip_id == trip.id)
        .options(selectinload(Expense.shares), selectinload(Expense.payments))
    )
    expenses = list(expense_result.scalars().all())

    paid = {p.id: Decimal("0") for p in participants}
    owed = {p.id: Decimal("0") for p in participants}
    total = Decimal("0")

    for expense in expenses:
        total += Decimal(expense.amount)
        for payment in expense.payments:
            paid[payment.participant_id] = paid.get(payment.participant_id, Decimal("0")) + Decimal(payment.amount)
        for share in expense.shares:
            owed[share.participant_id] = owed.get(share.participant_id, Decimal("0")) + Decimal(share.amount)

    names = {p.id: p.name for p in participants}
    balances: list[ParticipantBalance] = []
    net: list[tuple[UUID, Decimal]] = []
    for participant in participants:
        balance = paid[participant.id] - owed[participant.id]
        net.append((participant.id, balance))
        balances.append(
            ParticipantBalance(
                participant_id=participant.id,
                name=participant.name,
                paid=_money(paid[participant.id]),
                owed=_money(owed[participant.id]),
                balance=_money(balance),
            )
        )

    settlements: list[Settlement] = []
    creditors = sorted([(pid, bal) for pid, bal in net if bal > _TOLERANCE], key=lambda x: x[1], reverse=True)
    debtors = sorted([(pid, bal) for pid, bal in net if bal < -_TOLERANCE], key=lambda x: x[1])
    i = j = 0
    while i < len(creditors) and j < len(debtors):
        creditor_id, credit = creditors[i]
        debtor_id, debt = debtors[j]
        amount = min(credit, -debt)
        if amount > _TOLERANCE:
            settlements.append(
                Settlement(
                    from_participant_id=debtor_id,
                    from_name=names.get(debtor_id, "?"),
                    to_participant_id=creditor_id,
                    to_name=names.get(creditor_id, "?"),
                    amount=_money(amount),
                )
            )
        credit -= amount
        debt += amount
        creditors[i] = (creditor_id, credit)
        debtors[j] = (debtor_id, debt)
        if credit <= _TOLERANCE:
            i += 1
        if debt >= -_TOLERANCE:
            j += 1

    return CostSummary(
        currency=trip.currency or "CHF",
        total=_money(total),
        participants=balances,
        settlements=settlements,
    )


@router.get("/summary", response_model=CostSummary)
async def cost_summary(
    trip_id: UUID = Query(...),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> CostSummary:
    result = await db.execute(select(Trip).where(Trip.id == trip_id))
    trip = result.scalar_one_or_none()
    if not trip:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trip not found")
    return await build_cost_summary(db, trip)
