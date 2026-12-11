-- Migration: Add fields to existing tables + create new tables
-- Run with: psql -U reise -d reise -f migrations.sql

-- Places
ALTER TABLE places ADD COLUMN IF NOT EXISTS address VARCHAR(512);
ALTER TABLE places ADD COLUMN IF NOT EXISTS color VARCHAR(7);
ALTER TABLE places ADD COLUMN IF NOT EXISTS timezone VARCHAR(64);
ALTER TABLE places ADD COLUMN IF NOT EXISTS website VARCHAR(512);
ALTER TABLE places ADD COLUMN IF NOT EXISTS phone VARCHAR(64);
ALTER TABLE places ADD COLUMN IF NOT EXISTS tags JSONB;

-- Trips
ALTER TABLE trips ADD COLUMN IF NOT EXISTS budget NUMERIC(12, 2);
ALTER TABLE trips ADD COLUMN IF NOT EXISTS currency VARCHAR(3) NOT NULL DEFAULT 'CHF';
ALTER TABLE trips ADD COLUMN IF NOT EXISTS rating INTEGER;

-- Activities
ALTER TABLE activities ADD COLUMN IF NOT EXISTS start_time TIME;
ALTER TABLE activities ADD COLUMN IF NOT EXISTS end_time TIME;
ALTER TABLE activities ADD COLUMN IF NOT EXISTS calories INTEGER;

-- Expenses
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS date DATE;
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS paid_by VARCHAR(128);

-- Companions
ALTER TABLE companions ADD COLUMN IF NOT EXISTS email VARCHAR(256);
ALTER TABLE companions ADD COLUMN IF NOT EXISTS phone VARCHAR(64);
ALTER TABLE companions ADD COLUMN IF NOT EXISTS notes TEXT;

-- Journal entries
ALTER TABLE journal_entries ADD COLUMN IF NOT EXISTS mood VARCHAR(64);

-- Media items
ALTER TABLE media_items ADD COLUMN IF NOT EXISTS width INTEGER;
ALTER TABLE media_items ADD COLUMN IF NOT EXISTS height INTEGER;
ALTER TABLE media_items ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE media_items ADD COLUMN IF NOT EXISTS is_favorite BOOLEAN NOT NULL DEFAULT FALSE;

-- Weather records
ALTER TABLE weather_records ADD COLUMN IF NOT EXISTS humidity INTEGER;
ALTER TABLE weather_records ADD COLUMN IF NOT EXISTS wind_speed FLOAT;
ALTER TABLE weather_records ADD COLUMN IF NOT EXISTS feels_like FLOAT;

-- Wildlife sightings
ALTER TABLE wildlife_sightings ADD COLUMN IF NOT EXISTS habitat VARCHAR(128);
ALTER TABLE wildlife_sightings ADD COLUMN IF NOT EXISTS photo_key VARCHAR(512);

-- Gear items
ALTER TABLE gear_items ADD COLUMN IF NOT EXISTS category VARCHAR(128);
ALTER TABLE gear_items ADD COLUMN IF NOT EXISTS weight_grams FLOAT;
ALTER TABLE gear_items ADD COLUMN IF NOT EXISTS price NUMERIC(10, 2);
ALTER TABLE gear_items ADD COLUMN IF NOT EXISTS purchase_date DATE;
ALTER TABLE gear_items ADD COLUMN IF NOT EXISTS is_packed BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE gear_items ADD COLUMN IF NOT EXISTS trip_id UUID REFERENCES trips(id) ON DELETE SET NULL;

-- New table: accommodations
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
);

-- New table: bucket_list_items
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
);
