from datetime import date

from sqlalchemy import Boolean, Date, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class PackingItem(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "packing_items"

    name: Mapped[str] = mapped_column(String(256), nullable=False)
    category: Mapped[str] = mapped_column(String(64), nullable=False, default="General")
    quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    is_packed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    assignee: Mapped[str | None] = mapped_column(String(128), nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    position: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    trip_id: Mapped[str] = mapped_column(
        UUID(as_uuid=True), ForeignKey("trips.id", ondelete="CASCADE"), nullable=False, index=True
    )
    trip: Mapped["Trip"] = relationship("Trip", back_populates="packing_items")


class TripTodo(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "trip_todos"

    title: Mapped[str] = mapped_column(String(256), nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    due_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    priority: Mapped[int] = mapped_column(Integer, nullable=False, default=3)
    is_done: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    assignee: Mapped[str | None] = mapped_column(String(128), nullable=True)

    trip_id: Mapped[str] = mapped_column(
        UUID(as_uuid=True), ForeignKey("trips.id", ondelete="CASCADE"), nullable=False, index=True
    )
    trip: Mapped["Trip"] = relationship("Trip", back_populates="todos")
