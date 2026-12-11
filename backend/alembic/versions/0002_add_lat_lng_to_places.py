"""add lat/lng columns to places

Revision ID: 0002
Revises: 0001
Create Date: 2026-07-20 01:08:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from geoalchemy2 import Geometry

revision: str = "0002"
down_revision: Union[str, None] = "0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("places", sa.Column("lat", sa.Float(), nullable=False, server_default="0"))
    op.add_column("places", sa.Column("lng", sa.Float(), nullable=False, server_default="0"))
    op.execute("UPDATE places SET lat = ST_Y(location), lng = ST_X(location) WHERE location IS NOT NULL")
    op.alter_column("places", "lat", server_default=None)
    op.alter_column("places", "lng", server_default=None)


def downgrade() -> None:
    op.drop_column("places", "lng")
    op.drop_column("places", "lat")
