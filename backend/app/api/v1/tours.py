import uuid
import xml.etree.ElementTree as ET
from datetime import date, datetime
from math import asin, cos, radians, sin, sqrt
from pathlib import Path
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.tour import Tour
from app.models.trip import Trip
from app.models.user import User
from app.schemas.tour import TourRead, TourUpdate

router = APIRouter()

UPLOAD_DIR = Path(__file__).resolve().parent.parent.parent.parent / "static" / "uploads" / "tours"
MAX_POINTS = 1500


def _local(tag: str) -> str:
    return tag.rsplit("}", 1)[-1]


def _parse_iso(value: str) -> datetime | None:
    try:
        return datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError:
        return None


def _parse_gpx(raw: bytes) -> list[dict]:
    root = ET.fromstring(raw)
    points: list[dict] = []
    for element in root.iter():
        if _local(element.tag) != "trkpt":
            continue
        try:
            lat = float(element.get("lat", ""))
            lng = float(element.get("lon", ""))
        except ValueError:
            continue
        ele: float | None = None
        moment: datetime | None = None
        for child in element:
            name = _local(child.tag)
            if name == "ele" and child.text:
                try:
                    ele = float(child.text)
                except ValueError:
                    pass
            elif name == "time" and child.text:
                moment = _parse_iso(child.text)
        points.append({"lat": lat, "lng": lng, "ele": ele, "time": moment})
    return points


def _haversine(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    rlat1, rlng1, rlat2, rlng2 = map(radians, (lat1, lng1, lat2, lng2))
    dlat = rlat2 - rlat1
    dlng = rlng2 - rlng1
    h = sin(dlat / 2) ** 2 + cos(rlat1) * cos(rlat2) * sin(dlng / 2) ** 2
    return 2 * 6371 * asin(sqrt(h))


def _stats(points: list[dict]) -> dict:
    distance = 0.0
    ascent = 0.0
    descent = 0.0
    for a, b in zip(points, points[1:]):
        distance += _haversine(a["lat"], a["lng"], b["lat"], b["lng"])
        if a["ele"] is not None and b["ele"] is not None:
            delta = b["ele"] - a["ele"]
            if delta > 0:
                ascent += delta
            else:
                descent += -delta

    timed = [p["time"] for p in points if p["time"] is not None]
    duration = None
    if len(timed) >= 2:
        seconds = (max(timed) - min(timed)).total_seconds()
        duration = round(seconds / 60, 1) if seconds > 0 else None

    return {
        "distance_km": round(distance, 2),
        "ascent_m": round(ascent, 1),
        "descent_m": round(descent, 1),
        "duration_minutes": duration,
    }


def _simplify(points: list[dict]) -> list[list[float | None]]:
    if len(points) > MAX_POINTS:
        step = max(1, len(points) // MAX_POINTS)
        sampled = points[::step]
        if sampled[-1] is not points[-1]:
            sampled.append(points[-1])
        points = sampled
    return [[p["lat"], p["lng"], p["ele"]] for p in points]


@router.get("", response_model=list[TourRead])
async def list_tours(
    trip_id: UUID = Query(...),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[Tour]:
    result = await db.execute(
        select(Tour).where(Tour.trip_id == trip_id).order_by(Tour.date.desc().nulls_last(), Tour.created_at.desc())
    )
    return list(result.scalars().all())


@router.post("", response_model=TourRead, status_code=status.HTTP_201_CREATED)
async def upload_tour(
    trip_id: UUID = Form(...),
    file: UploadFile = File(...),
    name: str | None = Form(None),
    tour_type: str = Form("hike"),
    day: str | None = Form(None),
    notes: str | None = Form(None),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Tour:
    trip_result = await db.execute(select(Trip).where(Trip.id == trip_id))
    if not trip_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trip not found")

    parsed_day: date | None = None
    if day:
        try:
            parsed_day = date.fromisoformat(day)
        except ValueError:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Invalid day")

    raw = await file.read()
    try:
        points = _parse_gpx(raw)
    except ET.ParseError:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Invalid GPX file")
    if len(points) < 2:
        raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="GPX has no track points")

    filename = Path(file.filename or "track.gpx").name
    if not name:
        name = Path(filename).stem

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    stored_name = f"{uuid.uuid4().hex}_{filename}"
    (UPLOAD_DIR / stored_name).write_bytes(raw)

    stats = _stats(points)
    tour = Tour(
        trip_id=trip_id,
        name=name.strip(),
        tour_type=tour_type or "hike",
        date=parsed_day,
        notes=(notes or "").strip() or None,
        point_count=len(points),
        points=_simplify(points),
        file_key=f"uploads/tours/{stored_name}",
        **stats,
    )
    db.add(tour)
    await db.commit()
    await db.refresh(tour)
    return tour


@router.patch("/{tour_id}", response_model=TourRead)
async def update_tour(
    tour_id: UUID,
    body: TourUpdate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Tour:
    result = await db.execute(select(Tour).where(Tour.id == tour_id))
    tour = result.scalar_one_or_none()
    if not tour:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Tour not found")
    for key, value in body.model_dump(exclude_unset=True, by_alias=True).items():
        setattr(tour, key, value)
    await db.commit()
    await db.refresh(tour)
    return tour


@router.delete("/{tour_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_tour(
    tour_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> None:
    result = await db.execute(select(Tour).where(Tour.id == tour_id))
    tour = result.scalar_one_or_none()
    if not tour:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Tour not found")
    if tour.file_key:
        path = UPLOAD_DIR / Path(tour.file_key).name
        if path.exists():
            path.unlink()
    await db.delete(tour)
    await db.commit()
