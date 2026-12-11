from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import joinedload

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.activity import Activity
from app.models.expense import Expense
from app.models.journal import JournalEntry
from app.models.place import Place
from app.models.user import User
from app.models.weather import WeatherRecord
from app.models.wildlife import WildlifeSighting
from app.schemas.timeline import TimelineItem, TimelineResponse

router = APIRouter()


def _load_place(query, place_expr):
    return query.options(joinedload(place_expr))


@router.get("", response_model=TimelineResponse)
async def get_timeline(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> TimelineResponse:
    items: list[TimelineItem] = []

    # Journal entries
    result = await db.execute(
        select(JournalEntry)
        .options(joinedload(JournalEntry.place))
        .order_by(JournalEntry.date.desc().nulls_last())
    )
    for entry in result.scalars().all():
        items.append(TimelineItem(
            type="journal_entry",
            date=entry.date,
            title=entry.title,
            subtitle=entry.content[:120] if entry.content else None,
            place_id=entry.place_id,
            place_name=entry.place.name,
            place_slug=entry.place.slug,
            data={"id": str(entry.id), "content": entry.content},
        ))

    # Activities
    result = await db.execute(
        select(Activity)
        .options(joinedload(Activity.place))
        .order_by(Activity.date.desc().nulls_last())
    )
    for act in result.scalars().all():
        subtitle = act.activity_type.value
        if act.distance_km:
            subtitle += f" \u2022 {act.distance_km} km"
        if act.duration_minutes:
            subtitle += f" \u2022 {act.duration_minutes} min"
        items.append(TimelineItem(
            type="activity",
            date=act.date,
            title=act.name,
            subtitle=subtitle,
            place_id=act.place_id,
            place_name=act.place.name,
            place_slug=act.place.slug,
            data={"activity_type": act.activity_type.value, "id": str(act.id)},
        ))

    # Expenses
    result = await db.execute(
        select(Expense)
        .options(joinedload(Expense.place))
        .order_by(Expense.created_at.desc())
    )
    for exp in result.scalars().all():
        if not exp.place_id:
            continue
        title = exp.description or f"{exp.category or 'expense'}"
        subtitle = f"{exp.amount} {exp.currency}"
        if exp.category:
            subtitle += f" \u2022 {exp.category}"
        items.append(TimelineItem(
            type="expense",
            date=exp.created_at.date() if hasattr(exp.created_at, 'date') else None,
            title=title,
            subtitle=subtitle,
            place_id=exp.place_id,
            place_name=exp.place.name,
            place_slug=exp.place.slug,
            data={"amount": float(exp.amount), "currency": exp.currency, "category": exp.category, "id": str(exp.id)},
        ))

    # Weather records
    result = await db.execute(
        select(WeatherRecord)
        .options(joinedload(WeatherRecord.place))
        .order_by(WeatherRecord.date.desc().nulls_last())
    )
    for w in result.scalars().all():
        title = w.condition or "Weather"
        parts = []
        if w.temp_high is not None:
            parts.append(f"H {w.temp_high}\u00b0C")
        if w.temp_low is not None:
            parts.append(f"L {w.temp_low}\u00b0C")
        subtitle = " \u2022 ".join(parts) if parts else None
        items.append(TimelineItem(
            type="weather",
            date=w.date,
            title=title,
            subtitle=subtitle,
            place_id=w.place_id,
            place_name=w.place.name,
            place_slug=w.place.slug,
            data={"condition": w.condition, "temp_high": w.temp_high, "temp_low": w.temp_low, "id": str(w.id)},
        ))

    # Wildlife sightings
    result = await db.execute(
        select(WildlifeSighting)
        .options(joinedload(WildlifeSighting.place))
        .order_by(WildlifeSighting.date.desc().nulls_last())
    )
    for s in result.scalars().all():
        title = s.species
        subtitle = f"count: {s.count}" if s.count else None
        items.append(TimelineItem(
            type="wildlife",
            date=s.date,
            title=title,
            subtitle=subtitle,
            place_id=s.place_id,
            place_name=s.place.name,
            place_slug=s.place.slug,
            data={"species": s.species, "count": s.count, "notes": s.notes, "id": str(s.id)},
        ))

    # Sort all items by date descending (nulls last)
    items.sort(key=lambda x: x.date or date.min, reverse=True)

    return TimelineResponse(items=items)
