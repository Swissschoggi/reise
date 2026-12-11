import uuid
from datetime import date, datetime
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.models.place import Place
from app.models.trip import Trip
from app.models.activity import Activity, ActivityType
from app.models.expense import Expense
from app.models.media import MediaItem, MediaType
from geoalchemy2.functions import ST_MakePoint
import httpx

from app.utils.immich import search_assets_by_location, download_asset
from app.core.config import settings

router = APIRouter()


def _slug(name: str) -> str:
    return name.lower().replace(" ", "-").replace("ä", "ae").replace("ö", "oe").replace("ü", "ue")


def _parse_date(val: str | None) -> date | None:
    if not val:
        return None
    for fmt in ("%Y-%m-%d %H:%M:%S.%fZ", "%Y-%m-%dT%H:%M:%S.%fZ", "%Y-%m-%d", "%Y-%m-%dT%H:%M:%S.%f", "%d.%m.%Y"):
        try:
            return datetime.strptime(val, fmt).date()
        except ValueError:
            continue
    return None


# ── Surmai import ──────────────────────────────────────────────────────────


@router.post("/surmai")
async def import_surmai(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    raw = await file.read()
    import json
    try:
        data = json.loads(raw)
    except json.JSONDecodeError:
        raise HTTPException(400, "Invalid JSON")

    trip_data = data.get("trip")
    if not trip_data:
        raise HTTPException(400, "Missing trip object")

    created = {"places": [], "trips": [], "activities": [], "expenses": [], "media": []}

    # ── Places from destinations ──
    for dest in trip_data.get("destinations", []):
        lat = float(dest.get("latitude", 0))
        lng = float(dest.get("longitude", 0))
        name = dest["name"]
        slug = _slug(name)

        result = await db.execute(select(Place).where(Place.slug == slug))
        place = result.scalar_one_or_none()
        if not place:
            location = ST_MakePoint(lng, lat)
            place = Place(
                name=name,
                slug=slug,
                lat=lat,
                lng=lng,
                location=location,
                country=dest.get("countryName"),
                region=dest.get("stateName"),
            )
            db.add(place)
            await db.flush()
            created["places"].append(str(place.id))

        start = _parse_date(trip_data.get("startDate"))
        end = _parse_date(trip_data.get("endDate"))

        result2 = await db.execute(
            select(Trip).where(Trip.title == trip_data["name"], Trip.place_id == place.id)
        )
        trip = result2.scalar_one_or_none()
        if not trip:
            trip = Trip(
                title=trip_data["name"],
                notes=trip_data.get("description") or None,
                start_date=start,
                end_date=end,
                country=place.country,
                place_id=place.id,
            )
            db.add(trip)
            await db.flush()
            created["trips"].append(str(trip.id))

        # ── Activities (transportations → dives/flights, lodgings → camping) ──
        transportations = data.get("transportations")
        if transportations:
            for t in transportations:
                name = f"{t.get('type', 'Transport')} - {t.get('from', '')} → {t.get('to', '')}"
                act_type = ActivityType.FLIGHT if t.get("type") == "FLIGHT" else ActivityType.OTHER
                act_date = _parse_date(t.get("departureDate"))
                act = Activity(
                    activity_type=act_type,
                    name=name.strip(" -→"),
                    date=act_date,
                    place_id=place.id,
                    trip_id=trip.id,
                )
                db.add(act)
                await db.flush()
                created["activities"].append(str(act.id))

        lodgings = data.get("lodgings")
        if lodgings:
            for lod in lodgings:
                name = lod.get("name", "Accommodation")
                act_date = _parse_date(lod.get("checkInDate"))
                act = Activity(
                    activity_type=ActivityType.CAMPING,
                    name=name,
                    date=act_date,
                    notes=lod.get("address"),
                    place_id=place.id,
                    trip_id=trip.id,
                )
                db.add(act)
                await db.flush()
                created["activities"].append(str(act.id))

        activities = data.get("activities")
        if activities:
            for a in activities:
                name = a.get("name", "Activity")
                act_type = _map_activity_type(a.get("category", ""))
                act_date = _parse_date(a.get("date"))
                act = Activity(
                    activity_type=act_type,
                    name=name,
                    date=act_date,
                    notes=a.get("description"),
                    distance_km=_safe_float(a.get("distance")),
                    duration_minutes=_safe_float(a.get("duration")),
                    place_id=place.id,
                    trip_id=trip.id,
                )
                db.add(act)
                await db.flush()
                created["activities"].append(str(act.id))

        # ── Expenses ──
        expenses = data.get("expenses")
        if expenses:
            for exp in expenses:
                e = Expense(
                    amount=float(exp.get("amount", 0)),
                    currency=exp.get("currency", "CHF"),
                    category=exp.get("category"),
                    description=exp.get("description"),
                    place_id=place.id,
                    trip_id=trip.id,
                )
                db.add(e)
                await db.flush()
                created["expenses"].append(str(e.id))

        # ── Budget as expense ──
        budget = trip_data.get("budget")
        if budget and budget.get("value"):
            e = Expense(
                amount=float(budget["value"]),
                currency=budget.get("currency", "CHF"),
                category="budget",
                description=f"Budget for {trip_data['name']}",
                place_id=place.id,
                trip_id=trip.id,
            )
            db.add(e)
            await db.flush()
            created["expenses"].append(str(e.id))

    await db.commit()

    return {"imported": created}


# ── Immich import ──────────────────────────────────────────────────────────


@router.post("/immich/{place_id}")
async def import_immich_photos(
    place_id: uuid.UUID,
    radius_km: float = Form(10),
    limit: int = Form(20),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(Place).where(Place.id == place_id))
    place = result.scalar_one_or_none()
    if not place:
        raise HTTPException(404, "Place not found")

    assets = await search_assets_by_location(place.lat, place.lng, radius_km, limit)
    imported = []

    uploads_dir = Path(__file__).resolve().parent.parent.parent.parent / "static" / "uploads"
    uploads_dir.mkdir(parents=True, exist_ok=True)

    for asset in assets:
        asset_id = asset.get("id")
        if not asset_id:
            continue

        orig_name = asset.get("originalFileName", asset.get("originalFilename", f"immich_{asset_id}"))
        ext = asset.get("originalPath", "").rsplit(".", 1)[-1] if asset.get("originalPath") else "jpg"
        filename = f"{orig_name}.{ext}"

        existing = await db.execute(
            select(MediaItem).where(
                MediaItem.file_key == f"immich/{asset_id}",
                MediaItem.place_id == place_id,
            )
        )
        if existing.scalar_one_or_none():
            continue

        data = await download_asset(asset_id)
        if data is None:
            continue

        filename_stored = f"{asset_id}.{ext}"
        file_key = f"uploads/{filename_stored}"
        filepath = uploads_dir / filename_stored
        filepath.write_bytes(data)

        exif = asset.get("exifInfo") or {}
        taken = None
        if exif.get("dateTimeOriginal"):
            taken = _parse_date(exif["dateTimeOriginal"])

        item = MediaItem(
            media_type=MediaType.PHOTO,
            filename=filename,
            file_key=file_key,
            file_size=len(data),
            mimetype=f"image/{ext}" if ext in ("jpg", "jpeg", "png", "webp") else "image/jpeg",
            taken_at=taken,
            lat=exif.get("latitude"),
            lng=exif.get("longitude"),
            place_id=place_id,
        )
        db.add(item)
        await db.flush()
        imported.append(str(item.id))

    await db.commit()
    return {"imported": len(imported), "media_ids": imported}


# ── Tauche (dive log) import ─────────────────────────────────────────────


TAUCHE_API = "https://tauche.gaechter.me"


async def _find_or_create_place(db: AsyncSession, lat: float, lng: float, name: str, location_str: str | None) -> Place:
    result = await db.execute(
        select(Place).where(
            Place.lat.between(lat - 0.01, lat + 0.01),
            Place.lng.between(lng - 0.01, lng + 0.01),
        )
    )
    place = result.scalar_one_or_none()
    if place:
        return place

    country = None
    region = None
    if location_str and "," in location_str:
        parts = [p.strip() for p in location_str.split(",")]
        country = parts[-1]
        if len(parts) >= 2:
            region = parts[-2]

    slug = _slug(name or f"dive-{lat}-{lng}")
    result2 = await db.execute(select(Place).where(Place.slug == slug))
    if result2.scalar_one_or_none():
        slug = f"{slug}-{uuid.uuid4().hex[:6]}"

    location = ST_MakePoint(lng, lat)
    place = Place(name=name, slug=slug, lat=lat, lng=lng, location=location, country=country, region=region)
    db.add(place)
    await db.flush()
    return place


@router.post("/tauche")
async def import_tauche(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not settings.tauche_api_key:
        raise HTTPException(400, "TAUCHE_API_KEY not configured")

    async with httpx.AsyncClient() as client:
        resp = await client.get(
            f"{TAUCHE_API}/api/dives",
            headers={"x-api-key": settings.tauche_api_key},
            timeout=30,
        )
    if resp.status_code != 200:
        raise HTTPException(502, f"Tauche API returned {resp.status_code}")

    dives = resp.json()
    imported = {"activities": [], "places": []}

    for dive in dives:
        dive_site = dive.get("diveSite") or "Unknown"
        lat = dive.get("latitude")
        lng = dive.get("longitude")
        dive_date = _parse_date(dive.get("date"))
        duration = dive.get("durationMinutes")
        depth = dive.get("depthMeters")

        if not lat or not lng:
            continue

        place = await _find_or_create_place(db, lat, lng, dive_site, dive.get("location"))

        notes_parts = []
        if dive.get("diveCenter"):
            notes_parts.append(f"Center: {dive['diveCenter']}")
        if dive.get("buddy"):
            notes_parts.append(f"Buddy: {dive['buddy']}")
        if dive.get("waterTemperatureCelsius"):
            notes_parts.append(f"Water: {dive['waterTemperatureCelsius']}°C")
        if dive.get("visibilityMeters"):
            notes_parts.append(f"Visibility: {dive['visibilityMeters']}m")
        if dive.get("weightKg"):
            notes_parts.append(f"Weight: {dive['weightKg']}kg")
        if dive.get("suit") and dive["suit"] != "None":
            notes_parts.append(f"Suit: {dive['suit']}")
        if dive.get("gas"):
            notes_parts.append(f"Gas: {dive['gas']}")
        if dive.get("weather"):
            notes_parts.append(f"Weather: {dive['weather']}")
        if dive.get("waterType"):
            notes_parts.append(f"Water: {dive['waterType']}")
        if dive.get("diveType"):
            notes_parts.append(f"Type: {dive['diveType']}")
        if dive.get("pressureStartBar") and dive.get("pressureEndBar"):
            notes_parts.append(f"Pressure: {dive['pressureStartBar']}→{dive['pressureEndBar']} bar")
        if dive.get("notes"):
            notes_parts.append(dive["notes"])

        stats = {
            "depth_meters": depth,
            "duration_minutes": duration,
            "dive_site": dive_site,
            "dive_center": dive.get("diveCenter"),
            "buddy": dive.get("buddy"),
            "water_temp": dive.get("waterTemperatureCelsius"),
            "visibility": dive.get("visibilityMeters"),
            "weight_kg": dive.get("weightKg"),
            "suit": dive.get("suit"),
            "gas": dive.get("gas"),
            "weather": dive.get("weather"),
            "water_type": dive.get("waterType"),
            "dive_type": dive.get("diveType"),
            "pressure_start": dive.get("pressureStartBar"),
            "pressure_end": dive.get("pressureEndBar"),
            "cylinder_volume": dive.get("cylinderVolumeLiters"),
            "tauche_id": dive.get("id"),
        }

        tauche_id = dive.get("id")
        if tauche_id:
            existing = await db.execute(
                select(Activity.id).where(
                    Activity.stats["tauche_id"].astext == str(tauche_id),
                ).limit(1)
            )
            if existing.first():
                continue

        act = Activity(
            activity_type=ActivityType.DIVE,
            name=dive.get("diveTitle") or dive_site,
            date=dive_date,
            duration_minutes=float(duration) if duration else None,
            notes="; ".join(notes_parts) if notes_parts else None,
            stats=stats,
            place_id=place.id,
        )
        db.add(act)
        await db.flush()
        imported["activities"].append(str(act.id))
        if str(place.id) not in imported["places"]:
            imported["places"].append(str(place.id))

    await db.commit()
    return {"imported": len(imported["activities"]), "activities": imported["activities"], "places": imported["places"]}


def _safe_float(val: Any) -> float | None:
    if val is None:
        return None
    try:
        return float(val)
    except (ValueError, TypeError):
        return None


def _map_activity_type(category: str) -> ActivityType:
    cat = (category or "").lower()
    if "hike" in cat or "walk" in cat:
        return ActivityType.HIKE
    if "dive" in cat or "snorkel" in cat:
        return ActivityType.DIVE
    if "camp" in cat or "stay" in cat:
        return ActivityType.CAMPING
    if "flight" in cat:
        return ActivityType.FLIGHT
    if "climb" in cat:
        return ActivityType.CLIMB
    if "bike" in cat:
        return ActivityType.BIKE
    if "run" in cat:
        return ActivityType.RUN
    return ActivityType.OTHER
