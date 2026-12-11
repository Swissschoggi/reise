import enum
from datetime import date, time

from sqlalchemy import Date, Enum, Float, ForeignKey, Integer, String, Text, Time
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class ActivityType(str, enum.Enum):
    DIVE = "dive"
    HIKE = "hike"
    CAMPING = "camping"
    FLIGHT = "flight"
    CLIMB = "climb"
    BIKE = "bike"
    RUN = "run"
    OTHER = "other"


class Activity(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "activities"

    activity_type: Mapped[ActivityType] = mapped_column(
        Enum(ActivityType, name="activity_type"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(256), nullable=False)
    date: Mapped[date | None] = mapped_column(Date, nullable=True)
    duration_minutes: Mapped[float | None] = mapped_column(Float, nullable=True)
    distance_km: Mapped[float | None] = mapped_column(Float, nullable=True)
    elevation_gain: Mapped[float | None] = mapped_column(Float, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    stats: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    start_time: Mapped[time | None] = mapped_column(Time, nullable=True)
    end_time: Mapped[time | None] = mapped_column(Time, nullable=True)
    calories: Mapped[int | None] = mapped_column(Integer, nullable=True)

    place_id: Mapped[str] = mapped_column(
        UUID(as_uuid=True), ForeignKey("places.id", ondelete="CASCADE"), nullable=False
    )
    place: Mapped["Place"] = relationship("Place")

    trip_id: Mapped[str | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("trips.id", ondelete="SET NULL"), nullable=True
    )
    trip: Mapped["Trip | None"] = relationship("Trip", back_populates="activities")
