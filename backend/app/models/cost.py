from sqlalchemy import ForeignKey, Numeric, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class TripParticipant(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "trip_participants"

    name: Mapped[str] = mapped_column(String(128), nullable=False)

    trip_id: Mapped[str] = mapped_column(
        UUID(as_uuid=True), ForeignKey("trips.id", ondelete="CASCADE"), nullable=False, index=True
    )


class ExpenseShare(UUIDMixin, Base):
    __tablename__ = "expense_shares"

    amount: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)

    expense_id: Mapped[str] = mapped_column(
        UUID(as_uuid=True), ForeignKey("expenses.id", ondelete="CASCADE"), nullable=False, index=True
    )
    expense: Mapped["Expense"] = relationship("Expense", back_populates="shares")

    participant_id: Mapped[str] = mapped_column(
        UUID(as_uuid=True), ForeignKey("trip_participants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    participant: Mapped["TripParticipant"] = relationship("TripParticipant")


class ExpensePayment(UUIDMixin, Base):
    __tablename__ = "expense_payments"

    amount: Mapped[float] = mapped_column(Numeric(10, 2), nullable=False)

    expense_id: Mapped[str] = mapped_column(
        UUID(as_uuid=True), ForeignKey("expenses.id", ondelete="CASCADE"), nullable=False, index=True
    )
    expense: Mapped["Expense"] = relationship("Expense", back_populates="payments")

    participant_id: Mapped[str] = mapped_column(
        UUID(as_uuid=True), ForeignKey("trip_participants.id", ondelete="CASCADE"), nullable=False, index=True
    )
    participant: Mapped["TripParticipant"] = relationship("TripParticipant")
