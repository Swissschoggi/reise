from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.companion import Companion
from app.models.user import User
from app.schemas.companion import CompanionCreate, CompanionRead, CompanionUpdate

router = APIRouter()


@router.get("", response_model=list[CompanionRead])
async def list_companions(
    place_id: UUID | None = None,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    stmt = select(Companion)
    if place_id:
        stmt = stmt.where(Companion.place_id == place_id)
    stmt = stmt.order_by(Companion.created_at.desc())
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post("", response_model=CompanionRead, status_code=status.HTTP_201_CREATED)
async def create_companion(
    body: CompanionCreate,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    companion = Companion(**body.model_dump())
    db.add(companion)
    await db.commit()
    await db.refresh(companion)
    return companion


@router.patch("/{companion_id}", response_model=CompanionRead)
async def update_companion(
    companion_id: UUID,
    body: CompanionUpdate,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Companion).where(Companion.id == companion_id))
    companion = result.scalar_one_or_none()
    if not companion:
        raise HTTPException(status_code=404, detail="Companion not found")
    updates = body.model_dump(exclude_unset=True)
    for key, val in updates.items():
        setattr(companion, key, val)
    await db.commit()
    await db.refresh(companion)
    return companion


@router.delete("/{companion_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_companion(
    companion_id: UUID,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Companion).where(Companion.id == companion_id))
    companion = result.scalar_one_or_none()
    if not companion:
        raise HTTPException(status_code=404, detail="Companion not found")
    await db.delete(companion)
    await db.commit()
