from fastapi import APIRouter, Depends, Query
from sqlalchemy import or_
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.models.place import Place
from app.models.journal import JournalEntry
from app.models.activity import Activity
from app.models.expense import Expense

router = APIRouter()


@router.get("")
async def search(
    q: str = Query(..., min_length=1),
    limit: int = Query(10, le=50),
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    term = f"%{q}%"
    results = []

    places = await db.execute(
        select(Place).where(
            or_(
                Place.name.ilike(term),
                Place.description.ilike(term),
                Place.country.ilike(term),
                Place.region.ilike(term),
            )
        ).limit(limit)
    )
    for p in places.scalars().all():
        results.append({
            "type": "place",
            "id": str(p.id),
            "title": p.name,
            "subtitle": p.country or "",
            "url": f"/places/{p.id}",
        })

    journal = await db.execute(
        select(JournalEntry).where(
            or_(
                JournalEntry.title.ilike(term),
                JournalEntry.content.ilike(term),
            )
        ).limit(limit)
    )
    for j in journal.scalars().all():
        results.append({
            "type": "journal",
            "id": str(j.id),
            "title": j.title,
            "subtitle": j.content[:120] + "..." if len(j.content) > 120 else j.content,
            "url": f"/places/{j.place_id}",
        })

    activities = await db.execute(
        select(Activity).where(
            or_(
                Activity.name.ilike(term),
                Activity.notes.ilike(term),
            )
        ).limit(limit)
    )
    for a in activities.scalars().all():
        results.append({
            "type": "activity",
            "id": str(a.id),
            "title": a.name,
            "subtitle": a.activity_type,
            "url": f"/places/{a.place_id}",
        })

    expenses = await db.execute(
        select(Expense).where(
            or_(
                Expense.description.ilike(term),
                Expense.category.ilike(term),
            )
        ).limit(limit)
    )
    for e in expenses.scalars().all():
        results.append({
            "type": "expense",
            "id": str(e.id),
            "title": f"{e.amount} {e.currency}",
            "subtitle": e.description or e.category or "",
            "url": f"/places/{e.place_id}",
        })

    return {"results": results}
