from datetime import date

from sqlalchemy import Date, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class Trip(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "trips"

    title: Mapped[str] = mapped_column(String(256), nullable=False)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    start_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    end_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    budget: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    currency: Mapped[str] = mapped_column(String(3), default="CHF")
    rating: Mapped[int | None] = mapped_column(Integer, nullable=True)
    country: Mapped[str | None] = mapped_column(String(128), nullable=True, index=True)
    share_token: Mapped[str | None] = mapped_column(String(64), unique=True, index=True, nullable=True)

    place_id: Mapped[str | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("places.id", ondelete="SET NULL"), nullable=True
    )
    place: Mapped["Place | None"] = relationship("Place", back_populates="trips")

    activities: Mapped[list["Activity"]] = relationship("Activity", back_populates="trip", cascade="all, delete-orphan")
    journal_entries: Mapped[list["JournalEntry"]] = relationship("JournalEntry", back_populates="trip", cascade="all, delete-orphan")
    expenses: Mapped[list["Expense"]] = relationship("Expense", back_populates="trip", cascade="all, delete-orphan")
    wildlife_sightings: Mapped[list["WildlifeSighting"]] = relationship("WildlifeSighting", back_populates="trip", cascade="all, delete-orphan")
    media_items: Mapped[list["MediaItem"]] = relationship("MediaItem", back_populates="trip", cascade="all, delete-orphan")
    accommodations: Mapped[list["Accommodation"]] = relationship("Accommodation", back_populates="trip", cascade="all, delete-orphan")
    gear_items: Mapped[list["GearItem"]] = relationship("GearItem", back_populates="trip", cascade="all, delete-orphan")
    itinerary_items: Mapped[list["ItineraryItem"]] = relationship("ItineraryItem", back_populates="trip", cascade="all, delete-orphan")
    packing_items: Mapped[list["PackingItem"]] = relationship("PackingItem", back_populates="trip", cascade="all, delete-orphan")
    todos: Mapped[list["TripTodo"]] = relationship("TripTodo", back_populates="trip", cascade="all, delete-orphan")
    bookings: Mapped[list["Booking"]] = relationship("Booking", back_populates="trip", cascade="all, delete-orphan")
    documents: Mapped[list["TripDocument"]] = relationship("TripDocument", back_populates="trip", cascade="all, delete-orphan")
    tours: Mapped[list["Tour"]] = relationship("Tour", back_populates="trip", cascade="all, delete-orphan")
