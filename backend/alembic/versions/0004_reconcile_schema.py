"""reconcile schema with models

Adds fields and tables that were previously applied through migrations.sql so a
fresh ``alembic upgrade head`` produces the full schema. Statements are
idempotent to stay safe on databases that already ran the manual script.

Revision ID: 0004
Revises: 0003
Create Date: 2026-12-11 00:00:00.000000
"""

from typing import Sequence, Union

from alembic import op

revision: str = "0004"
down_revision: Union[str, None] = "0003"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

UPGRADE_STATEMENTS = [
    "ALTER TABLE places ADD COLUMN IF NOT EXISTS address VARCHAR(512)",
    "ALTER TABLE places ADD COLUMN IF NOT EXISTS color VARCHAR(7)",
    "ALTER TABLE places ADD COLUMN IF NOT EXISTS timezone VARCHAR(64)",
    "ALTER TABLE places ADD COLUMN IF NOT EXISTS website VARCHAR(512)",
    "ALTER TABLE places ADD COLUMN IF NOT EXISTS phone VARCHAR(64)",
    "ALTER TABLE places ADD COLUMN IF NOT EXISTS tags JSONB",
    "ALTER TABLE trips ADD COLUMN IF NOT EXISTS budget NUMERIC(12, 2)",
    "ALTER TABLE trips ADD COLUMN IF NOT EXISTS currency VARCHAR(3) NOT NULL DEFAULT 'CHF'",
    "ALTER TABLE trips ADD COLUMN IF NOT EXISTS rating INTEGER",
    "ALTER TABLE activities ADD COLUMN IF NOT EXISTS start_time TIME",
    "ALTER TABLE activities ADD COLUMN IF NOT EXISTS end_time TIME",
    "ALTER TABLE activities ADD COLUMN IF NOT EXISTS calories INTEGER",
    "ALTER TABLE expenses ADD COLUMN IF NOT EXISTS date DATE",
    "ALTER TABLE expenses ADD COLUMN IF NOT EXISTS paid_by VARCHAR(128)",
    "ALTER TABLE companions ADD COLUMN IF NOT EXISTS email VARCHAR(256)",
    "ALTER TABLE companions ADD COLUMN IF NOT EXISTS phone VARCHAR(64)",
    "ALTER TABLE companions ADD COLUMN IF NOT EXISTS notes TEXT",
    "ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS mood VARCHAR(64)",
    "ALTER TABLE media_items ADD COLUMN IF NOT EXISTS width INTEGER",
    "ALTER TABLE media_items ADD COLUMN IF NOT EXISTS height INTEGER",
    "ALTER TABLE media_items ADD COLUMN IF NOT EXISTS description TEXT",
    "ALTER TABLE media_items ADD COLUMN IF NOT EXISTS is_favorite BOOLEAN NOT NULL DEFAULT FALSE",
    "ALTER TABLE weather_records ADD COLUMN IF NOT EXISTS humidity INTEGER",
    "ALTER TABLE weather_records ADD COLUMN IF NOT EXISTS wind_speed FLOAT",
    "ALTER TABLE weather_records ADD COLUMN IF NOT EXISTS feels_like FLOAT",
    "ALTER TABLE wildlife_sightings ADD COLUMN IF NOT EXISTS habitat VARCHAR(128)",
    "ALTER TABLE wildlife_sightings ADD COLUMN IF NOT EXISTS photo_key VARCHAR(512)",
    "ALTER TABLE gear_items ADD COLUMN IF NOT EXISTS category VARCHAR(128)",
    "ALTER TABLE gear_items ADD COLUMN IF NOT EXISTS weight_grams FLOAT",
    "ALTER TABLE gear_items ADD COLUMN IF NOT EXISTS price NUMERIC(10, 2)",
    "ALTER TABLE gear_items ADD COLUMN IF NOT EXISTS purchase_date DATE",
    "ALTER TABLE gear_items ADD COLUMN IF NOT EXISTS is_packed BOOLEAN NOT NULL DEFAULT FALSE",
    "ALTER TABLE gear_items ADD COLUMN IF NOT EXISTS trip_id UUID REFERENCES trips(id) ON DELETE SET NULL",
    """
    CREATE TABLE IF NOT EXISTS accommodations (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(256) NOT NULL,
        address TEXT,
        check_in DATE,
        check_out DATE,
        price NUMERIC(10, 2),
        currency VARCHAR(3) NOT NULL DEFAULT 'CHF',
        rating INTEGER,
        notes TEXT,
        booking_url VARCHAR(512),
        booking_ref VARCHAR(128),
        lat FLOAT,
        lng FLOAT,
        place_id UUID NOT NULL REFERENCES places(id) ON DELETE CASCADE,
        trip_id UUID REFERENCES trips(id) ON DELETE SET NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ
    )
    """,
    """
    CREATE TABLE IF NOT EXISTS bucket_list_items (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        name VARCHAR(256) NOT NULL,
        reason TEXT,
        priority INTEGER NOT NULL DEFAULT 3,
        is_done BOOLEAN NOT NULL DEFAULT FALSE,
        done_date DATE,
        place_id UUID NOT NULL REFERENCES places(id) ON DELETE CASCADE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ
    )
    """,
]

DOWNGRADE_STATEMENTS = [
    "DROP TABLE IF EXISTS bucket_list_items",
    "DROP TABLE IF EXISTS accommodations",
    "ALTER TABLE gear_items DROP COLUMN IF EXISTS trip_id",
    "ALTER TABLE gear_items DROP COLUMN IF EXISTS is_packed",
    "ALTER TABLE gear_items DROP COLUMN IF EXISTS purchase_date",
    "ALTER TABLE gear_items DROP COLUMN IF EXISTS price",
    "ALTER TABLE gear_items DROP COLUMN IF EXISTS weight_grams",
    "ALTER TABLE gear_items DROP COLUMN IF EXISTS category",
    "ALTER TABLE wildlife_sightings DROP COLUMN IF EXISTS photo_key",
    "ALTER TABLE wildlife_sightings DROP COLUMN IF EXISTS habitat",
    "ALTER TABLE weather_records DROP COLUMN IF EXISTS feels_like",
    "ALTER TABLE weather_records DROP COLUMN IF EXISTS wind_speed",
    "ALTER TABLE weather_records DROP COLUMN IF EXISTS humidity",
    "ALTER TABLE media_items DROP COLUMN IF EXISTS is_favorite",
    "ALTER TABLE media_items DROP COLUMN IF EXISTS description",
    "ALTER TABLE media_items DROP COLUMN IF EXISTS height",
    "ALTER TABLE media_items DROP COLUMN IF EXISTS width",
    "ALTER TABLE journal_entries DROP COLUMN IF EXISTS mood",
    "ALTER TABLE companions DROP COLUMN IF EXISTS notes",
    "ALTER TABLE companions DROP COLUMN IF EXISTS phone",
    "ALTER TABLE companions DROP COLUMN IF EXISTS email",
    "ALTER TABLE expenses DROP COLUMN IF EXISTS paid_by",
    "ALTER TABLE expenses DROP COLUMN IF EXISTS date",
    "ALTER TABLE activities DROP COLUMN IF EXISTS calories",
    "ALTER TABLE activities DROP COLUMN IF EXISTS end_time",
    "ALTER TABLE activities DROP COLUMN IF EXISTS start_time",
    "ALTER TABLE trips DROP COLUMN IF EXISTS rating",
    "ALTER TABLE trips DROP COLUMN IF EXISTS currency",
    "ALTER TABLE trips DROP COLUMN IF EXISTS budget",
    "ALTER TABLE places DROP COLUMN IF EXISTS tags",
    "ALTER TABLE places DROP COLUMN IF EXISTS phone",
    "ALTER TABLE places DROP COLUMN IF EXISTS website",
    "ALTER TABLE places DROP COLUMN IF EXISTS timezone",
    "ALTER TABLE places DROP COLUMN IF EXISTS color",
    "ALTER TABLE places DROP COLUMN IF EXISTS address",
]


def upgrade() -> None:
    for statement in UPGRADE_STATEMENTS:
        op.execute(statement)


def downgrade() -> None:
    for statement in DOWNGRADE_STATEMENTS:
        op.execute(statement)
