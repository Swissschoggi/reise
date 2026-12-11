from datetime import date

from sqlalchemy import Date, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class WildlifeSighting(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "wildlife_sightings"

    species: Mapped[str] = mapped_column(String(256), nullable=False, index=True)
    count: Mapped[int | None] = mapped_column(Integer, nullable=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    date: Mapped[date | None] = mapped_column(Date, nullable=True)
    habitat: Mapped[str | None] = mapped_column(String(128), nullable=True)
    photo_key: Mapped[str | None] = mapped_column(String(512), nullable=True)

    place_id: Mapped[str] = mapped_column(
        UUID(as_uuid=True), ForeignKey("places.id", ondelete="CASCADE"), nullable=False
    )
    place: Mapped["Place"] = relationship("Place")

    trip_id: Mapped[str | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("trips.id", ondelete="SET NULL"), nullable=True
    )
    trip: Mapped["Trip | None"] = relationship("Trip", back_populates="wildlife_sightings")
