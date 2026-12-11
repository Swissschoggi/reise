from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.models.weather import WeatherRecord
from app.schemas.weather import WeatherRecordCreate, WeatherRecordRead, WeatherRecordUpdate
from app.utils.weather_api import fetch_weather, fetch_current_weather

router = APIRouter()


@router.get("/fetch")
async def fetch_weather_data(
    lat: float = Query(),
    lng: float = Query(),
    date: str | None = Query(None),
    user: User = Depends(get_current_user),
) -> dict:
    if date:
        result = await fetch_weather(lat, lng, date)
    else:
        result = await fetch_current_weather(lat, lng)
    if result:
        return result
    return {"temp_high": None, "temp_low": None, "condition": None, "data": None}


@router.get("", response_model=list[WeatherRecordRead])
async def list_weather_records(
    place_id: UUID | None = Query(None),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[WeatherRecord]:
    query = select(WeatherRecord)
    if place_id:
        query = query.where(WeatherRecord.place_id == place_id)
    result = await db.execute(query.order_by(WeatherRecord.date.desc()))
    return list(result.scalars().all())


@router.get("/{record_id}", response_model=WeatherRecordRead)
async def get_weather_record(
    record_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> WeatherRecord:
    result = await db.execute(select(WeatherRecord).where(WeatherRecord.id == record_id))
    record = result.scalar_one_or_none()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Weather record not found")
    return record


@router.post("", response_model=WeatherRecordRead, status_code=status.HTTP_201_CREATED)
async def create_weather_record(
    body: WeatherRecordCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> WeatherRecord:
    record = WeatherRecord(**body.model_dump(by_alias=True))
    db.add(record)
    await db.commit()
    await db.refresh(record)
    return record


@router.patch("/{record_id}", response_model=WeatherRecordRead)
async def update_weather_record(
    record_id: UUID,
    body: WeatherRecordUpdate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> WeatherRecord:
    result = await db.execute(select(WeatherRecord).where(WeatherRecord.id == record_id))
    record = result.scalar_one_or_none()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Weather record not found")
    for key, value in body.model_dump(by_alias=True, exclude_unset=True).items():
        setattr(record, key, value)
    await db.commit()
    await db.refresh(record)
    return record


@router.delete("/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_weather_record(
    record_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> None:
    result = await db.execute(select(WeatherRecord).where(WeatherRecord.id == record_id))
    record = result.scalar_one_or_none()
    if not record:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Weather record not found")
    await db.delete(record)
    await db.commit()
