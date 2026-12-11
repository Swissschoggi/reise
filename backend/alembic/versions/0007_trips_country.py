"""make trips country-based and place optional

Revision ID: 0007
Revises: 0006
Create Date: 2026-12-11 00:00:00.000000
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "0007"
down_revision: Union[str, None] = "0006"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column("trips", sa.Column("country", sa.String(128), nullable=True))
    op.create_index("ix_trips_country", "trips", ["country"])
    op.alter_column("trips", "place_id", existing_type=sa.Uuid(), nullable=True)
    op.execute("ALTER TABLE trips DROP CONSTRAINT IF EXISTS trips_place_id_fkey")
    op.execute(
        "ALTER TABLE trips ADD CONSTRAINT trips_place_id_fkey "
        "FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE SET NULL"
    )

    op.alter_column("expenses", "place_id", existing_type=sa.Uuid(), nullable=True)
    op.execute("ALTER TABLE expenses DROP CONSTRAINT IF EXISTS expenses_place_id_fkey")
    op.execute(
        "ALTER TABLE expenses ADD CONSTRAINT expenses_place_id_fkey "
        "FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE SET NULL"
    )


def downgrade() -> None:
    op.execute("ALTER TABLE expenses DROP CONSTRAINT IF EXISTS expenses_place_id_fkey")
    op.execute(
        "ALTER TABLE expenses ADD CONSTRAINT expenses_place_id_fkey "
        "FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE"
    )
    op.alter_column("expenses", "place_id", existing_type=sa.Uuid(), nullable=False)

    op.execute("ALTER TABLE trips DROP CONSTRAINT IF EXISTS trips_place_id_fkey")
    op.execute(
        "ALTER TABLE trips ADD CONSTRAINT trips_place_id_fkey "
        "FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE"
    )
    op.alter_column("trips", "place_id", existing_type=sa.Uuid(), nullable=False)
    op.drop_index("ix_trips_country", table_name="trips")
    op.drop_column("trips", "country")
