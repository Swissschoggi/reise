import re
import uuid
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from geoalchemy2.functions import ST_AsGeoJSON, ST_DWithin, ST_MakePoint
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user, get_optional_user
from app.core.database import get_db
from app.models.place import Place
from app.models.user import User
from app.schemas.place import PlaceCreate, PlaceRead, PlaceSummary, PlaceUpdate

router = APIRouter()


def _slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug or "place"


async def _unique_slug(db: AsyncSession, slug: str) -> str:
    result = await db.execute(select(Place.id).where(Place.slug == slug))
    if result.scalar_one_or_none() is None:
        return slug
    return f"{slug}-{uuid.uuid4().hex[:6]}"


@router.get("", response_model=list[PlaceSummary])
async def list_places(
    q: str | None = Query(None),
    lat: float | None = Query(None),
    lng: float | None = Query(None),
    radius_km: float | None = Query(None),
    db: AsyncSession = Depends(get_db),
) -> list[Place]:
    query = select(Place)

    if q:
        query = query.where(Place.name.ilike(f"%{q}%"))

    if lat and lng and radius_km:
        query = query.where(
            ST_DWithin(
                Place.location,
                ST_MakePoint(lng, lat),
                radius_km * 1000,
            )
        )

    result = await db.execute(query.order_by(Place.name))
    return list(result.scalars().all())


@router.get("/{place_id}", response_model=PlaceRead)
async def get_place(
    place_id: UUID,
    db: AsyncSession = Depends(get_db),
) -> Place:
    result = await db.execute(
        select(Place)
        .where(Place.id == place_id)
        .options(selectinload(Place.children))
    )
    place = result.scalar_one_or_none()
    if not place:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Place not found")

    return place


@router.post("", response_model=PlaceRead, status_code=status.HTTP_201_CREATED)
async def create_place(
    body: PlaceCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Place:
    location = ST_MakePoint(body.lng, body.lat)
    slug = await _unique_slug(db, _slugify(body.slug or body.name))
    place = Place(
        name=body.name,
        slug=slug,
        description=body.description,
        lat=body.lat,
        lng=body.lng,
        location=location,
        elevation=body.elevation,
        country=body.country,
        region=body.region,
        parent_id=body.parent_id,
        address=body.address,
        timezone=body.timezone,
        website=body.website,
        phone=body.phone,
        tags=body.tags,
        color=body.color,
    )
    db.add(place)
    await db.commit()
    await db.refresh(place)
    return place


@router.patch("/{place_id}", response_model=PlaceRead)
async def update_place(
    place_id: UUID,
    body: PlaceUpdate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Place:
    result = await db.execute(select(Place).where(Place.id == place_id))
    place = result.scalar_one_or_none()
    if not place:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Place not found")

    update_data = body.model_dump(exclude_unset=True)
    if "lat" in update_data or "lng" in update_data:
        lat = update_data.get("lat", place.lat)
        lng = update_data.get("lng", place.lng)
        update_data["location"] = ST_MakePoint(lng, lat)
    for key, value in update_data.items():
        setattr(place, key, value)

    await db.commit()
    await db.refresh(place)
    return place


@router.delete("/{place_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_place(
    place_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> None:
    result = await db.execute(select(Place).where(Place.id == place_id))
    place = result.scalar_one_or_none()
    if not place:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Place not found")

    await db.delete(place)
    await db.commit()
