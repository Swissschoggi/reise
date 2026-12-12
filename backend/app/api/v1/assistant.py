import json

import httpx
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.api.v1.costs import build_cost_summary
from app.core.config import settings
from app.core.database import get_db
from app.models.booking import Booking
from app.models.itinerary import ItineraryItem
from app.models.packing import PackingItem
from app.models.trip import Trip
from app.models.user import User
from app.schemas.assistant import ChatRequest

router = APIRouter()

MAX_HISTORY = 12


@router.post("/chat")
async def chat(
    body: ChatRequest,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> dict:
    if not settings.openai_api_key:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="AI assistant is not configured. Set OPENAI_API_KEY.",
        )

    result = await db.execute(select(Trip).where(Trip.id == body.trip_id))
    trip = result.scalar_one_or_none()
    if not trip:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trip not found")

    itinerary = list(
        (
            await db.execute(
                select(ItineraryItem)
                .where(ItineraryItem.trip_id == trip.id)
                .order_by(ItineraryItem.day.asc().nulls_last(), ItineraryItem.position)
            )
        )
        .scalars()
        .all()
    )
    bookings = list(
        (
            await db.execute(
                select(Booking)
                .where(Booking.trip_id == trip.id)
                .order_by(Booking.starts_at.asc().nulls_last())
            )
        )
        .scalars()
        .all()
    )
    packing = list(
        (
            await db.execute(
                select(PackingItem)
                .where(PackingItem.trip_id == trip.id)
                .order_by(PackingItem.category, PackingItem.position)
            )
        )
        .scalars()
        .all()
    )
    costs = await build_cost_summary(db, trip)

    context = {
        "trip": {
            "title": trip.title,
            "country": trip.country,
            "start_date": trip.start_date,
            "end_date": trip.end_date,
            "notes": trip.notes,
            "currency": trip.currency,
            "budget": float(trip.budget) if trip.budget is not None else None,
        },
        "itinerary": [
            {
                "day": item.day,
                "time": item.start_time,
                "title": item.title,
                "type": item.item_type,
                "notes": item.notes,
            }
            for item in itinerary[:200]
        ],
        "bookings": [
            {
                "type": booking.booking_type,
                "title": booking.title,
                "status": booking.status,
                "provider": booking.provider,
                "starts_at": booking.starts_at,
                "ends_at": booking.ends_at,
                "from": booking.from_location,
                "to": booking.to_location,
                "location": booking.location,
                "price": float(booking.price) if booking.price is not None else None,
                "currency": booking.currency,
            }
            for booking in bookings[:100]
        ],
        "packing": [
            {
                "name": item.name,
                "category": item.category,
                "quantity": item.quantity,
                "packed": item.is_packed,
            }
            for item in packing[:300]
        ],
        "costs": costs.model_dump(mode="json"),
    }

    system = (
        "You are REISE, a concise travel planning assistant. "
        "Use the trip context below to answer questions, spot gaps and suggest practical improvements. "
        "Never invent bookings or facts that are not present; say when something is missing. "
        "Prefer short, actionable answers and reply in the user's language.\n\n"
        f"Trip context JSON:\n{json.dumps(context, default=str)}"
    )

    history = [
        {"role": message.role, "content": message.content}
        for message in body.messages[-MAX_HISTORY:]
        if message.content.strip()
    ]
    if not history:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="No messages")

    payload = {
        "model": settings.openai_model,
        "messages": [{"role": "system", "content": system}, *history],
        "temperature": 0.4,
    }

    url = f"{settings.openai_base_url.rstrip('/')}/chat/completions"
    try:
        async with httpx.AsyncClient(timeout=60) as client:
            response = await client.post(
                url,
                headers={"Authorization": f"Bearer {settings.openai_api_key}"},
                json=payload,
            )
    except httpx.HTTPError as exc:
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail=f"AI request failed: {exc}")

    if response.status_code != 200:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"AI provider returned {response.status_code}",
        )

    try:
        reply = response.json()["choices"][0]["message"]["content"]
    except (KeyError, IndexError, ValueError):
        raise HTTPException(status_code=status.HTTP_502_BAD_GATEWAY, detail="Invalid AI response")

    return {"reply": reply}
