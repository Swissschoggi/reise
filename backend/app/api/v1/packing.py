from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.packing import PackingItem, TripTodo
from app.models.user import User
from app.schemas.packing import (
    PackingItemCreate,
    PackingItemRead,
    PackingItemUpdate,
    TodoCreate,
    TodoRead,
    TodoUpdate,
)

packing_router = APIRouter()
todos_router = APIRouter()


@packing_router.get("", response_model=list[PackingItemRead])
async def list_packing(
    trip_id: UUID = Query(...),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[PackingItem]:
    result = await db.execute(
        select(PackingItem)
        .where(PackingItem.trip_id == trip_id)
        .order_by(PackingItem.category, PackingItem.position, PackingItem.name)
    )
    return list(result.scalars().all())


@packing_router.post("", response_model=PackingItemRead, status_code=status.HTTP_201_CREATED)
async def create_packing_item(
    body: PackingItemCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> PackingItem:
    max_position = await db.execute(
        select(func.coalesce(func.max(PackingItem.position), -1)).where(PackingItem.trip_id == body.trip_id)
    )
    item = PackingItem(**body.model_dump(), position=max_position.scalar_one() + 1)
    db.add(item)
    await db.commit()
    await db.refresh(item)
    return item


@packing_router.patch("/{item_id}", response_model=PackingItemRead)
async def update_packing_item(
    item_id: UUID,
    body: PackingItemUpdate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> PackingItem:
    result = await db.execute(select(PackingItem).where(PackingItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Packing item not found")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(item, key, value)
    await db.commit()
    await db.refresh(item)
    return item


@packing_router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_packing_item(
    item_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> None:
    result = await db.execute(select(PackingItem).where(PackingItem.id == item_id))
    item = result.scalar_one_or_none()
    if not item:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Packing item not found")
    await db.delete(item)
    await db.commit()


@todos_router.get("", response_model=list[TodoRead])
async def list_todos(
    trip_id: UUID = Query(...),
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> list[TripTodo]:
    result = await db.execute(
        select(TripTodo)
        .where(TripTodo.trip_id == trip_id)
        .order_by(TripTodo.is_done, TripTodo.due_date.asc().nulls_last(), TripTodo.priority)
    )
    return list(result.scalars().all())


@todos_router.post("", response_model=TodoRead, status_code=status.HTTP_201_CREATED)
async def create_todo(
    body: TodoCreate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> TripTodo:
    todo = TripTodo(**body.model_dump())
    db.add(todo)
    await db.commit()
    await db.refresh(todo)
    return todo


@todos_router.patch("/{todo_id}", response_model=TodoRead)
async def update_todo(
    todo_id: UUID,
    body: TodoUpdate,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> TripTodo:
    result = await db.execute(select(TripTodo).where(TripTodo.id == todo_id))
    todo = result.scalar_one_or_none()
    if not todo:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="To-do not found")
    for key, value in body.model_dump(exclude_unset=True).items():
        setattr(todo, key, value)
    await db.commit()
    await db.refresh(todo)
    return todo


@todos_router.delete("/{todo_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_todo(
    todo_id: UUID,
    db: AsyncSession = Depends(get_db),
    user: User = Depends(get_current_user),
) -> None:
    result = await db.execute(select(TripTodo).where(TripTodo.id == todo_id))
    todo = result.scalar_one_or_none()
    if not todo:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="To-do not found")
    await db.delete(todo)
    await db.commit()
