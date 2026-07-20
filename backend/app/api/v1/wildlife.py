from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.models.wildlife import WildlifeSighting
from app.schemas.wildlife import WildlifeSightingCreate, WildlifeSightingRead, WildlifeSightingUpdate

router = APIRouter()


@router.get("", response_model=list[WildlifeSightingRead])
async def list_wildlife_sightings(
    place_id: UUID | None = Query(None),
    trip_id: UUID | None = Query(None),
    species: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[WildlifeSighting]:
    query = select(WildlifeSighting)
    if place_id:
        query = query.where(WildlifeSighting.place_id == place_id)
    if trip_id:
        query = query.where(WildlifeSighting.trip_id == trip_id)
    if species:
        query = query.where(WildlifeSighting.species.ilike(f"%{species}%"))
    result = await db.execute(query.order_by(WildlifeSighting.date.desc().nulls_last()))
    return list(result.scalars().all())


@router.get("/{sighting_id}", response_model=WildlifeSightingRead)
async def get_wildlife_sighting(
    sighting_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> WildlifeSighting:
    result = await db.execute(select(WildlifeSighting).where(WildlifeSighting.id == sighting_id))
    sighting = result.scalar_one_or_none()
    if not sighting:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sighting not found")
    return sighting


@router.post("", response_model=WildlifeSightingRead, status_code=status.HTTP_201_CREATED)
async def create_wildlife_sighting(
    body: WildlifeSightingCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> WildlifeSighting:
    sighting = WildlifeSighting(**body.model_dump(by_alias=True))
    db.add(sighting)
    await db.commit()
    await db.refresh(sighting)
    return sighting


@router.patch("/{sighting_id}", response_model=WildlifeSightingRead)
async def update_wildlife_sighting(
    sighting_id: UUID,
    body: WildlifeSightingUpdate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> WildlifeSighting:
    result = await db.execute(select(WildlifeSighting).where(WildlifeSighting.id == sighting_id))
    sighting = result.scalar_one_or_none()
    if not sighting:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sighting not found")
    for key, value in body.model_dump(by_alias=True, exclude_unset=True).items():
        setattr(sighting, key, value)
    await db.commit()
    await db.refresh(sighting)
    return sighting


@router.delete("/{sighting_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_wildlife_sighting(
    sighting_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> None:
    result = await db.execute(select(WildlifeSighting).where(WildlifeSighting.id == sighting_id))
    sighting = result.scalar_one_or_none()
    if not sighting:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Sighting not found")
    await db.delete(sighting)
    await db.commit()
