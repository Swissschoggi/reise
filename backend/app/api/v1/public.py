from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.costs import build_cost_summary
from app.core.database import get_db
from app.models.booking import Booking
from app.models.itinerary import ItineraryItem
from app.models.packing import PackingItem
from app.models.place import Place
from app.models.trip import Trip

router = APIRouter()


@router.get("/trips/{token}")
async def public_trip(token: str, db: AsyncSession = Depends(get_db)) -> dict:
    result = await db.execute(select(Trip).where(Trip.share_token == token))
    trip = result.scalar_one_or_none()
    if not trip:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trip not found")

    itinerary_result = await db.execute(
        select(ItineraryItem)
        .where(ItineraryItem.trip_id == trip.id)
        .order_by(
            ItineraryItem.day.asc().nulls_last(),
            ItineraryItem.position,
            ItineraryItem.start_time.asc().nulls_last(),
        )
    )
    itinerary = list(itinerary_result.scalars().all())

    place_ids = {item.place_id for item in itinerary if item.place_id}
    place_map: dict[UUID, Place] = {}
    if place_ids:
        places_result = await db.execute(select(Place).where(Place.id.in_(place_ids)))
        place_map = {place.id: place for place in places_result.scalars().all()}

    items = []
    for item in itinerary:
        place = place_map.get(item.place_id) if item.place_id else None
        items.append(
            {
                "id": str(item.id),
                "day": item.day,
                "title": item.title,
                "item_type": item.item_type,
                "start_time": item.start_time,
                "notes": item.notes,
                "lat": item.lat,
                "lng": item.lng,
                "place_id": item.place_id,
                "place_name": place.name if place else None,
            }
        )

    packing_result = await db.execute(
        select(PackingItem)
        .where(PackingItem.trip_id == trip.id)
        .order_by(PackingItem.category, PackingItem.position, PackingItem.name)
    )
    packing = [
        {
            "id": str(item.id),
            "name": item.name,
            "category": item.category,
            "quantity": item.quantity,
            "is_packed": item.is_packed,
            "assignee": item.assignee,
        }
        for item in packing_result.scalars().all()
    ]

    bookings_result = await db.execute(
        select(Booking)
        .where(Booking.trip_id == trip.id)
        .order_by(Booking.starts_at.asc().nulls_last(), Booking.day.asc().nulls_last())
    )
    bookings = [
        {
            "id": str(booking.id),
            "booking_type": booking.booking_type,
            "title": booking.title,
            "status": booking.status,
            "provider": booking.provider,
            "day": booking.day,
            "starts_at": booking.starts_at,
            "ends_at": booking.ends_at,
            "from_location": booking.from_location,
            "to_location": booking.to_location,
            "location": booking.location,
            "price": booking.price,
            "currency": booking.currency,
            "travellers": booking.travellers,
        }
        for booking in bookings_result.scalars().all()
    ]

    summary = await build_cost_summary(db, trip)

    points = []
    seen = set()
    for item in itinerary:
        if item.lat is None or item.lng is None:
            continue
        key = (round(item.lat, 5), round(item.lng, 5))
        if key in seen:
            continue
        seen.add(key)
        points.append(
            {
                "id": str(item.id),
                "name": item.title,
                "lat": item.lat,
                "lng": item.lng,
                "day": item.day,
            }
        )

    return {
        "trip": {
            "id": str(trip.id),
            "title": trip.title,
            "country": trip.country,
            "start_date": trip.start_date,
            "end_date": trip.end_date,
            "notes": trip.notes,
            "currency": trip.currency,
            "rating": trip.rating,
        },
        "itinerary": items,
        "packing": packing,
        "bookings": bookings,
        "costs": summary.model_dump(),
        "points": points,
    }
