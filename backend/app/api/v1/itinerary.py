from datetime import date
from math import asin, cos, radians, sin, sqrt
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.itinerary import ItineraryItem
from app.models.user import User
from app.schemas.itinerary import (
    ItineraryAutoSort,
    ItineraryItemCreate,
    ItineraryItemRead,
    ItineraryItemUpdate,
    ItineraryReorder,
)

router = APIRouter()


def _haversine(a: ItineraryItem, b: ItineraryItem) -> float:
    lat1, lng1, lat2, lng2 = map(radians, (a.lat, a.lng, b.lat, b.lng))
    dlat = lat2 - lat1
    dlng = lng2 - lng1
    h = sin(dlat / 2) ** 2 + cos(lat1) * cos(lat2) * sin(dlng / 2) ** 2
    return 2 * 6371 * asin(sqrt(h))


def _route_length(route: list[ItineraryItem]) -> float:
    return sum(_haversine(route[i], route[i + 1]) for i in range(len(route) - 1))


def _nearest_neighbor(points: list[ItineraryItem]) -> list[ItineraryItem]:
    route = [points[0]]
    remaining = points[1:]
    while remaining:
        last = route[-1]
        nxt = min(remaining, key=lambda p: _haversine(last, p))
        route.append(nxt)
        remaining.remove(nxt)
    return route


def _two_opt(route: list[ItineraryItem]) -> list[ItineraryItem]:
    best = route[:]
    best_length = _route_length(best)
    improved = True
    while improved:
        improved = False
        for i in range(1, len(best) - 1):
            for j in range(i + 1, len(best)):
                candidate = best[:i] + best[i : j + 1][::-1] + best[j + 1 :]
                length = _route_length(candidate)
                if length + 1e-9 < best_length:
                    best, best_length = candidate, length
                    improved = True
    return best


def _optimize_route(points: list[ItineraryItem]) -> list[ItineraryItem]:
    if len(points) < 3:
        return points
    return _two_opt(_nearest_neighbor(points))


def _day_filter(column, day):
    return column.is_(None) if day is None else column == day


@router.get("", response_model=list[ItineraryItemRead])
async def list_itinerary(
    trip_id: UUID = Query(...),
    day: date | None = Query(None, description="ISO date to filter by"),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[ItineraryItem]:
    query = select(ItineraryItem).where(ItineraryItem.trip_id == trip_id)
    if day is not None:
        query = query.where(ItineraryItem.day == day)
    query = query.order_by(
        ItineraryItem.day.asc().nulls_last(),
        ItineraryItem.position,
        ItineraryItem.start_time.asc().nulls_last(),
    )
    result = await db.execute(query)
    return list(result.scalars().all())


@router.post("/reorder", response_model=list[ItineraryItemRead])
async def reorder_itinerary(
    body: ItineraryReorder,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[ItineraryItem]:
    ids = [entry.id for entry in body.items]
    result = await db.execute(select(ItineraryItem).where(ItineraryItem.id.in_(ids)))
    items = {item.id: item for item in result.scalars().all()}

    for entry in body.items:
        item = items.get(entry.id)
        if not item:
            continue
        item.day = entry.day
        item.position = entry.position

    await db.commit()

    refreshed = await db.execute(select(ItineraryItem).where(ItineraryItem.id.in_(ids)))
    touched = sorted(
        refreshed.scalars().all(),
        key=lambda i: (i.day or date.min, i.position),
    )
    return touched


@router.post("/auto-sort", response_model=list[ItineraryItemRead])
async def auto_sort_itinerary(
    body: ItineraryAutoSort,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[ItineraryItem]:
    result = await db.execute(
        select(ItineraryItem)
        .where(
            ItineraryItem.trip_id == body.trip_id,
            _day_filter(ItineraryItem.day, body.day),
        )
        .order_by(ItineraryItem.position, ItineraryItem.start_time.asc().nulls_last())
    )
    items = list(result.scalars().all())

    located = [item for item in items if item.lat is not None and item.lng is not None]
    unlocated = [item for item in items if item.lat is None or item.lng is None]

    ordered = _optimize_route(located)
    for index, item in enumerate(ordered):
        item.position = index
    for index, item in enumerate(unlocated):
        item.position = len(ordered) + index

    await db.commit()

    ids = [item.id for item in items]
    refreshed = await db.execute(select(ItineraryItem).where(ItineraryItem.id.in_(ids)))
    return sorted(refreshed.scalars().all(), key=lambda item: item.position)


@router.get("/{item_id}", response_model=ItineraryItemRead)
async def get_itinerary_item(
    item_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ItineraryItem:
    result = await db.execute(select(ItineraryItem).where(ItineraryItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Itinerary item not found")
    return item


@router.post("", response_model=ItineraryItemRead, status_code=status.HTTP_201_CREATED)
async def create_itinerary_item(
    body: ItineraryItemCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ItineraryItem:
    max_position = await db.execute(
        select(func.coalesce(func.max(ItineraryItem.position), -1)).where(
            ItineraryItem.trip_id == body.trip_id,
            _day_filter(ItineraryItem.day, body.day),
        )
    )
    item = ItineraryItem(
        **body.model_dump(),
        position=max_position.scalar_one() + 1,
    )
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


@router.patch("/{item_id}", response_model=ItineraryItemRead)
async def update_itinerary_item(
    item_id: UUID,
    body: ItineraryItemUpdate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> ItineraryItem:
    result = await db.execute(select(ItineraryItem).where(ItineraryItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Itinerary item not found")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(item, key, value)
    await db.commit()
    await db.refresh(item)
    return item


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_itinerary_item(
    item_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> None:
    result = await db.execute(select(ItineraryItem).where(ItineraryItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Itinerary item not found")
    await db.delete(item)
    await db.commit()
