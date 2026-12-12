import shutil
import uuid
from datetime import date
from pathlib import Path
from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.document import TripDocument
from app.models.trip import Trip
from app.models.user import User
from app.schemas.document import DocumentRead, DocumentUpdate

router = APIRouter()

UPLOAD_DIR = Path(__file__).resolve().parent.parent.parent.parent / "static" / "uploads" / "documents"


def _path(file_key: str) -> Path:
    return UPLOAD_DIR / Path(file_key).name


@router.get("", response_model=list[DocumentRead])
async def list_documents(
    trip_id: UUID = Query(...),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[TripDocument]:
    result = await db.execute(
        select(TripDocument)
        .where(TripDocument.trip_id == trip_id)
        .order_by(TripDocument.created_at.desc())
    )
    return list(result.scalars().all())


@router.post("", response_model=DocumentRead, status_code=status.HTTP_201_CREATED)
async def upload_document(
    trip_id: UUID = Form(...),
    file: UploadFile = File(...),
    title: str | None = Form(None),
    category: str = Form("other"),
    day: str | None = Form(None),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> TripDocument:
    trip_result = await db.execute(select(Trip).where(Trip.id == trip_id))
    if not trip_result.scalar_one_or_none():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Trip not found")

    parsed_day: date | None = None
    if day:
        try:
            parsed_day = date.fromisoformat(day)
        except ValueError:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="Invalid day")

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    safe_name = Path(file.filename or "file").name
    stored_name = f"{uuid.uuid4().hex}_{safe_name}"
    dest = UPLOAD_DIR / stored_name
    with dest.open("wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    document = TripDocument(
        trip_id=trip_id,
        filename=safe_name,
        file_key=f"uploads/documents/{stored_name}",
        file_size=dest.stat().st_size,
        mimetype=file.content_type,
        title=(title or "").strip() or None,
        category=category or "other",
        day=parsed_day,
    )
    db.add(document)
    await db.commit()
    await db.refresh(document)
    return document


@router.patch("/{document_id}", response_model=DocumentRead)
async def update_document(
    document_id: UUID,
    body: DocumentUpdate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> TripDocument:
    result = await db.execute(select(TripDocument).where(TripDocument.id == document_id))
    document = result.scalar_one_or_none()
    if not document:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(document, key, value)
    await db.commit()
    await db.refresh(document)
    return document


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_document(
    document_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> None:
    result = await db.execute(select(TripDocument).where(TripDocument.id == document_id))
    document = result.scalar_one_or_none()
    if not document:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")
    path = _path(document.file_key)
    if path.exists():
        path.unlink()
    await db.delete(document)
    await db.commit()
