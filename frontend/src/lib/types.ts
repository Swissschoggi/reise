export interface PlaceSummary {
  id: string;
  name: string;
  slug: string;
  lat: number;
  lng: number;
  country: string | null;
  region: string | null;
}

export interface PlaceRead {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  lat: number;
  lng: number;
  elevation: number | null;
  country: string | null;
  region: string | null;
  is_public: boolean;
  parent_id: string | null;
  children: PlaceRead[] | null;
  created_at: string;
  updated_at: string | null;
}

export interface TripSummary {
  id: string;
  title: string;
  start_date: string | null;
  end_date: string | null;
}

export interface TripRead {
  id: string;
  title: string;
  notes: string | null;
  start_date: string | null;
  end_date: string | null;
  place_id: string;
  created_at: string;
  updated_at: string | null;
}

export interface JournalEntry {
  id: string;
  title: string;
  content: string;
  date: string | null;
  place_id: string;
  trip_id: string | null;
  created_at: string;
}

export interface ActivityRead {
  id: string;
  activity_type: string;
  name: string;
  date: string | null;
  duration_minutes: number | null;
  distance_km: number | null;
  elevation_gain: number | null;
  notes: string | null;
  place_id: string;
  trip_id: string | null;
  created_at: string;
}
