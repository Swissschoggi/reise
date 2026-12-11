from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.gear import GearItem
from app.models.user import User
from app.schemas.gear import GearItemCreate, GearItemRead, GearItemUpdate

router = APIRouter()


@router.get("", response_model=list[GearItemRead])
async def list_gear(
    trip_id: UUID | None = None,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[GearItem]:
    stmt = select(GearItem)
    if trip_id:
        stmt = stmt.where(GearItem.trip_id == trip_id)
    stmt = stmt.order_by(GearItem.name)
    result = await db.execute(stmt)
    return list(result.scalars().all())


@router.get("/{gear_id}", response_model=GearItemRead)
async def get_gear(
    gear_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> GearItem:
    result = await db.execute(select(GearItem).where(GearItem.id == gear_id))
    gear = result.scalar_one_or_none()
    if not gear:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Gear item not found")
    return gear


@router.post("", response_model=GearItemRead, status_code=status.HTTP_201_CREATED)
async def create_gear(
    body: GearItemCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> GearItem:
    gear = GearItem(**body.model_dump())
    db.add(gear)
    await db.commit()
    await db.refresh(gear)
    return gear


@router.patch("/{gear_id}", response_model=GearItemRead)
async def update_gear(
    gear_id: UUID,
    body: GearItemUpdate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> GearItem:
    result = await db.execute(select(GearItem).where(GearItem.id == gear_id))
    gear = result.scalar_one_or_none()
    if not gear:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Gear item not found")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(gear, key, value)
    await db.commit()
    await db.refresh(gear)
    return gear


@router.delete("/{gear_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_gear(
    gear_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> None:
    result = await db.execute(select(GearItem).where(GearItem.id == gear_id))
    gear = result.scalar_one_or_none()
    if not gear:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Gear item not found")
    await db.delete(gear)
    await db.commit()
