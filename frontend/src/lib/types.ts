export interface PlaceSummary {
  id: string;
  name: string;
  slug: string;
  lat: number;
  lng: number;
  country: string | null;
  region: string | null;
  color: string | null;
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
  address: string | null;
  timezone: string | null;
  website: string | null;
  phone: string | null;
  tags: string[] | null;
  color: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface TripSummary {
  id: string;
  title: string;
  start_date: string | null;
  end_date: string | null;
  country: string | null;
  place_id: string | null;
}

export interface TripRead {
  id: string;
  title: string;
  notes: string | null;
  start_date: string | null;
  end_date: string | null;
  country: string | null;
  place_id: string | null;
  budget: number | null;
  currency: string;
  rating: number | null;
  share_token: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface ExpenseRead {
  id: string;
  amount: number;
  currency: string;
  category: string | null;
  description: string | null;
  date: string | null;
  paid_by: string | null;
  place_id: string | null;
  trip_id: string | null;
  created_at: string;
  shares?: ExpenseSplit[];
  payments?: ExpenseSplit[];
}

export interface ExpenseSplit {
  id: string;
  participant_id: string;
  amount: number;
}

export interface TripParticipant {
  id: string;
  trip_id: string;
  name: string;
  created_at: string;
}

export interface ParticipantBalance {
  participant_id: string;
  name: string;
  paid: number;
  owed: number;
  balance: number;
}

export interface Settlement {
  from_participant_id: string;
  from_name: string;
  to_participant_id: string;
  to_name: string;
  amount: number;
}

export interface CostSummary {
  currency: string;
  total: number;
  participants: ParticipantBalance[];
  settlements: Settlement[];
}

export interface JournalEntry {
  id: string;
  title: string;
  content: string;
  date: string | null;
  mood: string | null;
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
  start_time: string | null;
  end_time: string | null;
  calories: number | null;
  place_id: string;
  trip_id: string | null;
  created_at: string;
}

export interface WildlifeSightingRead {
  id: string;
  species: string;
  count: number | null;
  notes: string | null;
  date: string | null;
  habitat: string | null;
  photo_key: string | null;
  place_id: string;
  trip_id: string | null;
}

export interface MediaItem {
  id: string;
  media_type: string;
  filename: string;
  file_key: string;
  file_size: number | null;
  mimetype: string | null;
  taken_at: string | null;
  width: number | null;
  height: number | null;
  description: string | null;
  is_favorite: boolean;
  place_id: string;
  trip_id: string | null;
  activity_id: string | null;
  created_at: string;
}

export interface WeatherRecordRead {
  id: string;
  date: string;
  temp_high: number | null;
  temp_low: number | null;
  condition: string | null;
  humidity: number | null;
  wind_speed: number | null;
  feels_like: number | null;
  place_id: string;
}

export interface TimelineItem {
  type: string;
  date: string | null;
  title: string;
  subtitle: string | null;
  place_id: string;
  place_name: string;
  place_slug: string;
  data: Record<string, unknown>;
}

export interface TimelineResponse {
  items: TimelineItem[];
}

export interface CompanionRead {
  id: string;
  name: string;
  relation: string | null;
  contact: string | null;
  email: string | null;
  phone: string | null;
  notes: string | null;
  place_id: string;
  created_at: string;
}

export interface GearItemRead {
  id: string;
  name: string;
  brand: string | null;
  model: string | null;
  category: string | null;
  weight_grams: number | null;
  price: number | null;
  purchase_date: string | null;
  is_packed: boolean;
  notes: string | null;
  trip_id: string | null;
  created_at: string;
}

export interface AccommodationRead {
  id: string;
  name: string;
  address: string | null;
  check_in: string | null;
  check_out: string | null;
  price: number | null;
  currency: string;
  rating: number | null;
  notes: string | null;
  booking_url: string | null;
  booking_ref: string | null;
  lat: number | null;
  lng: number | null;
  place_id: string;
  trip_id: string | null;
  created_at: string;
}

export interface BucketListItemRead {
  id: string;
  name: string;
  reason: string | null;
  priority: number;
  is_done: boolean;
  done_date: string | null;
  place_id: string;
  created_at: string;
}

export interface SearchResult {
  type: string;
  id: string;
  title: string;
  subtitle: string;
  url: string;
}

export interface SearchResponse {
  results: SearchResult[];
}

export interface ItineraryItem {
  id: string;
  trip_id: string;
  day: string | null;
  title: string;
  item_type: string;
  place_id: string | null;
  start_time: string | null;
  notes: string | null;
  lat: number | null;
  lng: number | null;
  position: number;
  created_at: string;
  updated_at: string | null;
}

export interface PackingItem {
  id: string;
  trip_id: string;
  name: string;
  category: string;
  quantity: number;
  is_packed: boolean;
  assignee: string | null;
  notes: string | null;
  position: number;
  created_at: string;
  updated_at: string | null;
}

export interface TripTodo {
  id: string;
  trip_id: string;
  title: string;
  notes: string | null;
  due_date: string | null;
  priority: number;
  is_done: boolean;
  assignee: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface BookingAttachment {
  id: string;
  filename: string;
  file_key: string;
  file_size: number | null;
  mimetype: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface Booking {
  id: string;
  trip_id: string;
  booking_type: string;
  title: string;
  status: string;
  provider: string | null;
  confirmation_code: string | null;
  day: string | null;
  starts_at: string | null;
  ends_at: string | null;
  from_location: string | null;
  to_location: string | null;
  location: string | null;
  price: number | null;
  currency: string;
  travellers: number;
  notes: string | null;
  attachments: BookingAttachment[];
  created_at: string;
  updated_at: string | null;
}

export interface PublicItineraryItem {
  id: string;
  day: string | null;
  title: string;
  item_type: string;
  start_time: string | null;
  notes: string | null;
  lat: number | null;
  lng: number | null;
  place_id: string | null;
  place_name: string | null;
}

export interface PublicPacking {
  id: string;
  name: string;
  category: string;
  quantity: number;
  is_packed: boolean;
  assignee: string | null;
}

export interface PublicBooking {
  id: string;
  booking_type: string;
  title: string;
  status: string;
  provider: string | null;
  day: string | null;
  starts_at: string | null;
  ends_at: string | null;
  from_location: string | null;
  to_location: string | null;
  location: string | null;
  price: number | null;
  currency: string;
  travellers: number;
}

export interface PublicPoint {
  id: string;
  name: string;
  lat: number;
  lng: number;
  day: string | null;
}

export interface PublicTrip {
  trip: {
    id: string;
    title: string;
    country: string | null;
    start_date: string | null;
    end_date: string | null;
    notes: string | null;
    currency: string;
    rating: number | null;
  };
  itinerary: PublicItineraryItem[];
  packing: PublicPacking[];
  bookings: PublicBooking[];
  costs: CostSummary;
  points: PublicPoint[];
}

export interface AtlasSpend {
  currency: string;
  amount: number;
}

export interface AtlasCountry {
  country: string;
  trips: number;
  days: number;
  first_date: string | null;
  last_date: string | null;
  spend: AtlasSpend[];
}

export interface AtlasStats {
  totals: {
    trips: number;
    countries: number;
    days: number;
    upcoming: number;
    spend: AtlasSpend[];
  };
  countries: AtlasCountry[];
}

export interface TripDocument {
  id: string;
  trip_id: string;
  filename: string;
  file_key: string;
  file_size: number | null;
  mimetype: string | null;
  title: string | null;
  category: string;
  day: string | null;
  created_at: string;
  updated_at: string | null;
}

export interface Tour {
  id: string;
  trip_id: string;
  name: string;
  tour_type: string;
  date: string | null;
  distance_km: number | null;
  ascent_m: number | null;
  descent_m: number | null;
  duration_minutes: number | null;
  point_count: number;
  points: number[][] | null;
  notes: string | null;
  file_key: string | null;
  created_at: string;
  updated_at: string | null;
}
