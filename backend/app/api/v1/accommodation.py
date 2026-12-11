from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.accommodation import Accommodation
from app.models.user import User
from app.schemas.accommodation import AccommodationCreate, AccommodationRead, AccommodationUpdate

router = APIRouter()


@router.get("", response_model=list[AccommodationRead])
async def list_accommodations(
    place_id: UUID | None = None,
    trip_id: UUID | None = None,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    stmt = select(Accommodation)
    if place_id:
        stmt = stmt.where(Accommodation.place_id == place_id)
    if trip_id:
        stmt = stmt.where(Accommodation.trip_id == trip_id)
    stmt = stmt.order_by(Accommodation.check_in.desc().nullslast(), Accommodation.created_at.desc())
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post("", response_model=AccommodationRead, status_code=status.HTTP_201_CREATED)
async def create_accommodation(
    body: AccommodationCreate,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    accommodation = Accommodation(**body.model_dump())
    db.add(accommodation)
    await db.commit()
    await db.refresh(accommodation)
    return accommodation


@router.patch("/{accommodation_id}", response_model=AccommodationRead)
async def update_accommodation(
    accommodation_id: UUID,
    body: AccommodationUpdate,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Accommodation).where(Accommodation.id == accommodation_id))
    accommodation = result.scalar_one_or_none()
    if not accommodation:
        raise HTTPException(status_code=404, detail="Accommodation not found")
    updates = body.model_dump(exclude_unset=True)
    for key, val in updates.items():
        setattr(accommodation, key, val)
    await db.commit()
    await db.refresh(accommodation)
    return accommodation


@router.delete("/{accommodation_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_accommodation(
    accommodation_id: UUID,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Accommodation).where(Accommodation.id == accommodation_id))
    accommodation = result.scalar_one_or_none()
    if not accommodation:
        raise HTTPException(status_code=404, detail="Accommodation not found")
    await db.delete(accommodation)
    await db.commit()
