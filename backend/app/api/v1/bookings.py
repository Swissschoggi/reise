import shutil
import uuid
from pathlib import Path
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.booking import Booking, BookingAttachment
from app.models.user import User
from app.schemas.booking import (
    BookingAttachmentRead,
    BookingCreate,
    BookingRead,
    BookingUpdate,
)

router = APIRouter()

UPLOAD_DIR = Path(__file__).resolve().parent.parent.parent.parent / "static" / "uploads" / "bookings"

_LOAD = (selectinload(Booking.attachments),)


async def _reload(db: AsyncSession, booking_id: UUID) -> Booking:
    result = await db.execute(select(Booking).where(Booking.id == booking_id).options(*_LOAD))
    return result.scalar_one()


def _attachment_path(file_key: str) -> Path:
    return UPLOAD_DIR / Path(file_key).name


@router.get("", response_model=list[BookingRead])
async def list_bookings(
    trip_id: UUID = Query(...),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[Booking]:
    result = await db.execute(
        select(Booking)
        .where(Booking.trip_id == trip_id)
        .options(*_LOAD)
        .order_by(Booking.starts_at.asc().nulls_last(), Booking.day.asc().nulls_last(), Booking.created_at)
    )
    return list(result.scalars().all())


@router.get("/{booking_id}", response_model=BookingRead)
async def get_booking(
    booking_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Booking:
    result = await db.execute(select(Booking).where(Booking.id == booking_id).options(*_LOAD))
    booking = result.scalar_one_or_none()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
    return booking


@router.post("", response_model=BookingRead, status_code=status.HTTP_201_CREATED)
async def create_booking(
    body: BookingCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Booking:
    booking = Booking(**body.model_dump())
    db.add(booking)
    await db.commit()
    return await _reload(db, booking.id)


@router.patch("/{booking_id}", response_model=BookingRead)
async def update_booking(
    booking_id: UUID,
    body: BookingUpdate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> Booking:
    result = await db.execute(select(Booking).where(Booking.id == booking_id))
    booking = result.scalar_one_or_none()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(booking, key, value)
    await db.commit()
    return await _reload(db, booking.id)


@router.delete("/{booking_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_booking(
    booking_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> None:
    result = await db.execute(select(Booking).where(Booking.id == booking_id).options(*_LOAD))
    booking = result.scalar_one_or_none()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")
    for attachment in booking.attachments:
        path = _attachment_path(attachment.file_key)
        if path.exists():
            path.unlink()
    await db.delete(booking)
    await db.commit()


@router.post(
    "/{booking_id}/attachments",
    response_model=BookingAttachmentRead,
    status_code=status.HTTP_201_CREATED,
)
async def upload_attachment(
    booking_id: UUID,
    file: UploadFile,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> BookingAttachment:
    result = await db.execute(select(Booking).where(Booking.id == booking_id))
    booking = result.scalar_one_or_none()
    if not booking:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Booking not found")

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    safe_name = Path(file.filename or "file").name
    stored_name = f"{uuid.uuid4().hex}_{safe_name}"
    dest = UPLOAD_DIR / stored_name
    with dest.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    attachment = BookingAttachment(
        booking_id=booking_id,
        filename=safe_name,
        file_key=f"uploads/bookings/{stored_name}",
        file_size=dest.stat().st_size,
        mimetype=file.content_type,
    )
    db.add(attachment)
    await db.commit()
    await db.refresh(attachment)
    return attachment


@router.delete("/{booking_id}/attachments/{attachment_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_attachment(
    booking_id: UUID,
    attachment_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> None:
    result = await db.execute(
        select(BookingAttachment).where(
            BookingAttachment.id == attachment_id,
            BookingAttachment.booking_id == booking_id,
        )
    )
    attachment = result.scalar_one_or_none()
    if not attachment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Attachment not found")

    path = _attachment_path(attachment.file_key)
    if path.exists():
        path.unlink()
    await db.delete(attachment)
    await db.commit()
