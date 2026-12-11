from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.bucket_list import BucketListItem
from app.models.user import User
from app.schemas.bucket_list import BucketListItemCreate, BucketListItemRead, BucketListItemUpdate

router = APIRouter()


@router.get("", response_model=list[BucketListItemRead])
async def list_bucket_list(
    place_id: UUID | None = None,
    is_done: bool | None = None,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    stmt = select(BucketListItem)
    if place_id:
        stmt = stmt.where(BucketListItem.place_id == place_id)
    if is_done is not None:
        stmt = stmt.where(BucketListItem.is_done == is_done)
    stmt = stmt.order_by(BucketListItem.priority, BucketListItem.created_at.desc())
    result = await db.execute(stmt)
    return result.scalars().all()


@router.post("", response_model=BucketListItemRead, status_code=status.HTTP_201_CREATED)
async def create_bucket_list_item(
    body: BucketListItemCreate,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    item = BucketListItem(**body.model_dump())
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


@router.patch("/{item_id}", response_model=BucketListItemRead)
async def update_bucket_list_item(
    item_id: UUID,
    body: BucketListItemUpdate,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(BucketListItem).where(BucketListItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Bucket list item not found")
    updates = body.model_dump(exclude_unset=True)
    for key, val in updates.items():
        setattr(item, key, val)
    await db.commit()
    await db.refresh(item)
    return item


@router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_bucket_list_item(
    item_id: UUID,
    db: AsyncSession = Depends(get_db),
    _current_user: User = Depends(get_current_user),
):
    result = await db.execute(select(BucketListItem).where(BucketListItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=404, detail="Bucket list item not found")
    await db.delete(item)
    await db.commit()
