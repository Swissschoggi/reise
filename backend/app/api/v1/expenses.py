from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.cost import ExpensePayment, ExpenseShare
from app.models.expense import Expense
from app.models.user import User
from app.schemas.expense import ExpenseCreate, ExpenseRead, ExpenseUpdate

router = APIRouter()

_LOAD = (selectinload(Expense.shares), selectinload(Expense.payments))


async def _reload(db: AsyncSession, expense_id: UUID) -> Expense:
    result = await db.execute(
        select(Expense).where(Expense.id == expense_id).options(*_LOAD)
    )
    return result.scalar_one()


def _add_splits(db: AsyncSession, expense_id: UUID, shares, payments) -> None:
    for entry in shares:
        db.add(ExpenseShare(expense_id=expense_id, participant_id=entry["participant_id"], amount=entry["amount"]))
    for entry in payments:
        db.add(ExpensePayment(expense_id=expense_id, participant_id=entry["participant_id"], amount=entry["amount"]))


@router.get("", response_model=list[ExpenseRead])
async def list_expenses(
    place_id: UUID | None = Query(None),
    trip_id: UUID | None = Query(None),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[Expense]:
    query = select(Expense).options(*_LOAD)
    if place_id:
        query = query.where(Expense.place_id == place_id)
    if trip_id:
        query = query.where(Expense.trip_id == trip_id)
    result = await db.execute(query.order_by(Expense.created_at.desc()))
    return list(result.scalars().all())


@router.get("/{expense_id}", response_model=ExpenseRead)
async def get_expense(
    expense_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Expense:
    result = await db.execute(select(Expense).where(Expense.id == expense_id).options(*_LOAD))
    expense = result.scalar_one_or_none()
    if not expense:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Expense not found")
    return expense


@router.post("", response_model=ExpenseRead, status_code=status.HTTP_201_CREATED)
async def create_expense(
    body: ExpenseCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Expense:
    data = body.model_dump(by_alias=True)
    shares = data.pop("shares", [])
    payments = data.pop("payments", [])

    expense = Expense(**data)
    db.add(expense)
    await db.flush()
    _add_splits(db, expense.id, shares, payments)
    await db.commit()
    return await _reload(db, expense.id)


@router.patch("/{expense_id}", response_model=ExpenseRead)
async def update_expense(
    expense_id: UUID,
    body: ExpenseUpdate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Expense:
    result = await db.execute(select(Expense).where(Expense.id == expense_id))
    expense = result.scalar_one_or_none()
    if not expense:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Expense not found")

    data = body.model_dump(exclude_unset=True, by_alias=True)
    shares = data.pop("shares", None)
    payments = data.pop("payments", None)
    for key, value in data.items():
        setattr(expense, key, value)

    if shares is not None:
        await db.execute(delete(ExpenseShare).where(ExpenseShare.expense_id == expense.id))
        _add_splits(db, expense.id, shares, [])
    if payments is not None:
        await db.execute(delete(ExpensePayment).where(ExpensePayment.expense_id == expense.id))
        _add_splits(db, expense.id, [], payments)

    await db.commit()
    return await _reload(db, expense.id)


@router.delete("/{expense_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_expense(
    expense_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> None:
    result = await db.execute(select(Expense).where(Expense.id == expense_id))
    expense = result.scalar_one_or_none()
    if not expense:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Expense not found")
    await db.delete(expense)
    await db.commit()
