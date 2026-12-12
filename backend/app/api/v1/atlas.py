from collections import defaultdict
from datetime import date
from decimal import Decimal

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.expense import Expense
from app.models.trip import Trip
from app.models.user import User

router = APIRouter()


def _trip_days(trip: Trip) -> int:
    if not trip.start_date:
        return 0
    if not trip.end_date:
        return 1
    return max(1, (trip.end_date - trip.start_date).days + 1)


@router.get("")
async def atlas(
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> dict:
    trips = list((await db.execute(select(Trip))).scalars().all())
    expenses = list((await db.execute(select(Expense))).scalars().all())

    spend_by_trip: dict[str, dict[str, Decimal]] = defaultdict(lambda: defaultdict(Decimal))
    for expense in expenses:
        if expense.trip_id:
            currency = expense.currency or "CHF"
            spend_by_trip[expense.trip_id][currency] += Decimal(expense.amount)

    today = date.today()
    total_days = 0
    upcoming = 0
    total_spend: dict[str, Decimal] = defaultdict(Decimal)
    countries: dict[str, dict] = {}

    for trip in trips:
        days = _trip_days(trip)
        total_days += days
        if trip.start_date and trip.start_date > today:
            upcoming += 1

        trip_spend = spend_by_trip.get(trip.id, {})
        for currency, amount in trip_spend.items():
            total_spend[currency] += amount

        country = (trip.country or "").strip()
        if not country:
            continue

        entry = countries.setdefault(
            country,
            {
                "country": country,
                "trips": 0,
                "days": 0,
                "first_date": None,
                "last_date": None,
                "spend": defaultdict(Decimal),
            },
        )
        entry["trips"] += 1
        entry["days"] += days
        if trip.start_date:
            if entry["first_date"] is None or trip.start_date < entry["first_date"]:
                entry["first_date"] = trip.start_date
            if entry["last_date"] is None or trip.start_date > entry["last_date"]:
                entry["last_date"] = trip.start_date
        for currency, amount in trip_spend.items():
            entry["spend"][currency] += amount

    country_list = []
    for entry in countries.values():
        country_list.append(
            {
                "country": entry["country"],
                "trips": entry["trips"],
                "days": entry["days"],
                "first_date": entry["first_date"],
                "last_date": entry["last_date"],
                "spend": [
                    {"currency": currency, "amount": float(amount)}
                    for currency, amount in sorted(entry["spend"].items())
                ],
            }
        )
    country_list.sort(key=lambda c: (c["last_date"] or date.min, c["trips"]), reverse=True)

    return {
        "totals": {
            "trips": len(trips),
            "countries": len(country_list),
            "days": total_days,
            "upcoming": upcoming,
            "spend": [
                {"currency": currency, "amount": float(amount)}
                for currency, amount in sorted(total_spend.items())
            ],
        },
        "countries": country_list,
    }
