import shutil
from pathlib import Path
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.media import MediaItem, MediaType
from app.models.user import User
from app.schemas.media import MediaItemRead, MediaItemUpdate

router = APIRouter()

UPLOAD_DIR = Path(__file__).resolve().parent.parent.parent.parent / "static" / "uploads"


@router.get("", response_model=list[MediaItemRead])
async def list_media(
    place_id: UUID | None = None,
    trip_id: UUID | None = None,
    activity_id: UUID | None = None,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[MediaItem]:
    query = select(MediaItem)
    if place_id:
        query = query.where(MediaItem.place_id == place_id)
    if trip_id:
        query = query.where(MediaItem.trip_id == trip_id)
    if activity_id:
        query = query.where(MediaItem.activity_id == activity_id)
    result = await db.execute(query.order_by(MediaItem.created_at.desc()))
    return list(result.scalars().all())


@router.post("/upload", response_model=MediaItemRead, status_code=status.HTTP_201_CREATED)
async def upload_media(
    place_id: UUID,
    file: UploadFile,
    media_type: str = "photo",
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> MediaItem:
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

    dest = UPLOAD_DIR / file.filename
    with dest.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    item = MediaItem(
        media_type=media_type,
        filename=file.filename,
        file_key=f"uploads/{file.filename}",
        file_size=dest.stat().st_size,
        mimetype=file.content_type,
        place_id=place_id,
    )
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


@router.patch("/{media_id}", response_model=MediaItemRead)
async def update_media(
    media_id: UUID,
    body: MediaItemUpdate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> MediaItem:
    result = await db.execute(select(MediaItem).where(MediaItem.id == media_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Media not found")
    for key, val in body.model_dump(exclude_unset=True).items():
        setattr(item, key, val)
    await db.commit()
    await db.refresh(item)
    return item


@router.delete("/{media_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_media(
    media_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> None:
    result = await db.execute(select(MediaItem).where(MediaItem.id == media_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Media not found")

    file_path = UPLOAD_DIR / item.filename
    if file_path.exists():
        file_path.unlink()

    await db.delete(item)
    await db.commit()
