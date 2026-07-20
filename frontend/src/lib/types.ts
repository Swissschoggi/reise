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
