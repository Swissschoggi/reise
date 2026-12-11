from datetime import date

from sqlalchemy import Date, Float, ForeignKey, Numeric, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class Expense(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "expenses"

    amount: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)
    currency: Mapped[str] = mapped_column(String(3), default="CHF")
    category: Mapped[str | None] = mapped_column(String(128), nullable=True)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    date: Mapped[date | None] = mapped_column(Date, nullable=True)
    paid_by: Mapped[str | None] = mapped_column(String(128), nullable=True)

    place_id: Mapped[str | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("places.id", ondelete="SET NULL"), nullable=True
    )
    place: Mapped["Place | None"] = relationship("Place")

    trip_id: Mapped[str | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("trips.id", ondelete="SET NULL"), nullable=True
    )
    trip: Mapped["Trip | None"] = relationship("Trip", back_populates="expenses")

    shares: Mapped[list["ExpenseShare"]] = relationship(
        "ExpenseShare", back_populates="expense", cascade="all, delete-orphan"
    )
    payments: Mapped[list["ExpensePayment"]] = relationship(
        "ExpensePayment", back_populates="expense", cascade="all, delete-orphan"
    )
