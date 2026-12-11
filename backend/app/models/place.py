from geoalchemy2 import Geometry
from sqlalchemy import Boolean, Float, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base, TimestampMixin, UUIDMixin


class Place(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "places"

    name: Mapped[str] = mapped_column(String(256), nullable=False, index=True)
    slug: Mapped[str] = mapped_column(String(256), unique=True, index=True, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    lat: Mapped[float] = mapped_column(Float, nullable=False)
    lng: Mapped[float] = mapped_column(Float, nullable=False)
    location: Mapped[bytes] = mapped_column(
        Geometry(geometry_type="POINT", srid=4326), nullable=False
    )
    geometry: Mapped[bytes | None] = mapped_column(
        Geometry(geometry_type="POLYGON", srid=4326), nullable=True
    )
    elevation: Mapped[float | None] = mapped_column(Float, nullable=True)
    country: Mapped[str | None] = mapped_column(String(128), nullable=True)
    region: Mapped[str | None] = mapped_column(String(128), nullable=True)
    is_public: Mapped[bool] = mapped_column(Boolean, default=False)
    address: Mapped[str | None] = mapped_column(String(512), nullable=True)
    timezone: Mapped[str | None] = mapped_column(String(64), nullable=True)
    website: Mapped[str | None] = mapped_column(String(512), nullable=True)
    phone: Mapped[str | None] = mapped_column(String(64), nullable=True)
    tags: Mapped[list | None] = mapped_column(JSONB, nullable=True)
    color: Mapped[str | None] = mapped_column(String(7), nullable=True)

    parent_id: Mapped[str | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("places.id", ondelete="SET NULL"), nullable=True
    )

    parent: Mapped["Place | None"] = relationship(
        "Place", remote_side="Place.id", back_populates="children"
    )
    children: Mapped[list["Place"]] = relationship(
        "Place", back_populates="parent", cascade="all, delete-orphan", lazy="selectin"
    )

    trips: Mapped[list["Trip"]] = relationship("Trip", back_populates="place", cascade="all, delete-orphan")
    companions: Mapped[list["Companion"]] = relationship("Companion", back_populates="place", cascade="all, delete-orphan")
