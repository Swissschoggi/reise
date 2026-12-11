from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.activity import Activity
from app.models.user import User
from app.schemas.activity import ActivityCreate, ActivityRead, ActivityUpdate
from app.utils.flight_api import lookup_flight

router = APIRouter()


@router.get("/lookup/flight")
async def flight_lookup(
    flight_number: str = Query(),
    user: User = Depends(get_current_user),
) -> dict:
    result = await lookup_flight(flight_number)
    if result:
        return result
    return {"flight_number": flight_number, "name": flight_number, "error": "not found"}


@router.get("", response_model=list[ActivityRead])
async def list_activities(
    place_id: UUID | None = Query(None),
    trip_id: UUID | None = Query(None),
    activity_type: str | None = Query(None),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[Activity]:
    query = select(Activity)
    if place_id:
        query = query.where(Activity.place_id == place_id)
    if trip_id:
        query = query.where(Activity.trip_id == trip_id)
    if activity_type:
        query = query.where(Activity.activity_type == activity_type)
    result = await db.execute(query.order_by(Activity.date.desc().nulls_last()))
    return list(result.scalars().all())


@router.get("/{activity_id}", response_model=ActivityRead)
async def get_activity(
    activity_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Activity:
    result = await db.execute(select(Activity).where(Activity.id == activity_id))
    activity = result.scalar_one_or_none()
    if not activity:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Activity not found")
    return activity


@router.post("", response_model=ActivityRead, status_code=status.HTTP_201_CREATED)
async def create_activity(
    body: ActivityCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Activity:
    activity = Activity(**body.model_dump(by_alias=True))
    db.add(activity)
    await db.commit()
    await db.refresh(activity)
    return activity


@router.patch("/{activity_id}", response_model=ActivityRead)
async def update_activity(
    activity_id: UUID,
    body: ActivityUpdate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Activity:
    result = await db.execute(select(Activity).where(Activity.id == activity_id))
    activity = result.scalar_one_or_none()
    if not activity:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Activity not found")
    for key, value in body.model_dump(by_alias=True, exclude_unset=True).items():
        setattr(activity, key, value)
    await db.commit()
    await db.refresh(activity)
    return activity


@router.delete("/{activity_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_activity(
    activity_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> None:
    result = await db.execute(select(Activity).where(Activity.id == activity_id))
    activity = result.scalar_one_or_none()
    if not activity:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Activity not found")
    await db.delete(activity)
    await db.commit()
