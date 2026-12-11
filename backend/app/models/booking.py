from datetime import date, datetime

from sqlalchemy import Date, DateTime, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class Booking(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "bookings"

    booking_type: Mapped[str] = mapped_column(String(32), nullable=False, default="other", index=True)
    title: Mapped[str] = mapped_column(String(256), nullable=False)
    status: Mapped[str] = mapped_column(String(32), nullable=False, default="confirmed")
    provider: Mapped[str | None] = mapped_column(String(256), nullable=True)
    confirmation_code: Mapped[str | None] = mapped_column(String(128), nullable=True)
    day: Mapped[date | None] = mapped_column(Date, nullable=True, index=True)
    starts_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    ends_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    from_location: Mapped[str | None] = mapped_column(String(256), nullable=True)
    to_location: Mapped[str | None] = mapped_column(String(256), nullable=True)
    location: Mapped[str | None] = mapped_column(String(256), nullable=True)
    price: Mapped[float | None] = mapped_column(Numeric(10, 2), nullable=True)
    currency: Mapped[str] = mapped_column(String(3), default="CHF")
    travellers: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)

    trip_id: Mapped[str] = mapped_column(
        UUID(as_uuid=True), ForeignKey("trips.id", ondelete="CASCADE"), nullable=False, index=True
    )
    trip: Mapped["Trip"] = relationship("Trip", back_populates="bookings")

    attachments: Mapped[list["BookingAttachment"]] = relationship(
        "BookingAttachment", back_populates="booking", cascade="all, delete-orphan"
    )


class BookingAttachment(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "booking_attachments"

    filename: Mapped[str] = mapped_column(String(512), nullable=False)
    file_key: Mapped[str] = mapped_column(String(512), nullable=False)
    file_size: Mapped[int | None] = mapped_column(Integer, nullable=True)
    mimetype: Mapped[str | None] = mapped_column(String(128), nullable=True)

    booking_id: Mapped[str] = mapped_column(
        UUID(as_uuid=True), ForeignKey("bookings.id", ondelete="CASCADE"), nullable=False, index=True
    )
    booking: Mapped["Booking"] = relationship("Booking", back_populates="attachments")
