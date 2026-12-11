import { useState, type FormEvent } from "react";
import { useParams, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { PlaceRead, TripSummary, JournalEntry, ActivityRead, ExpenseRead, WildlifeSightingRead, WeatherRecordRead, CompanionRead, AccommodationRead, BucketListItemRead } from "@/lib/types";
import { PhotoGallery } from "@/components/ui/PhotoGallery";
import { CollapsibleSection, AddWildlifeForm, AddWeatherForm, AddExpenseForm, Empty, EntryCard } from "@/components/ui/InlineForms";

function ImmichImport({ placeId, token }: { placeId: string; token: string | null }) {
  const queryClient = useQueryClient();
  const [show, setShow] = useState(false);
  const [radius, setRadius] = useState("10");
  const [limit, setLimit] = useState("20");
  const [result, setResult] = useState<string | null>(null);

  const import_ = useMutation({
    mutationFn: async () => {
      const form = new FormData();
      form.append("radius_km", radius);
      form.append("limit", limit);
      const res = await api.post(`/v1/import/immich/${placeId}`, form, token, {});
      if (!res.ok) throw new Error((await res.json()).detail || "Import failed");
      return res.json();
    },
    onSuccess: (data) => {
      setResult(`Imported ${data.imported} photos`);
      queryClient.invalidateQueries({ queryKey: ["media", placeId] });
    },
    onError: (err) => setResult(`Error: ${err.message}`),
  });

  return (
    <div className="mt-3">
      <button onClick={() => setShow(!show)}
        className="w-full border border-neutral-700 bg-neutral-800 py-2 text-xs tracking-wider text-neutral-400 hover:bg-neutral-700 hover:text-white transition-all">
        {show ? "CANCEL" : "IMPORT PHOTOS FROM IMMICH"}
      </button>
      {show && (
        <div className="mt-2 border border-neutral-800 p-3 space-y-2">
          <div className="flex gap-2">
            <div className="flex-1">
              <p className="text-[9px] tracking-wider text-neutral-700 mb-1">RADIUS (km)</p>
              <input type="number" value={radius} onChange={(e) => setRadius(e.target.value)}
                className="w-full border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 focus:border-neutral-600 focus:outline-none" />
            </div>
            <div className="flex-1">
              <p className="text-[9px] tracking-wider text-neutral-700 mb-1">LIMIT</p>
              <input type="number" value={limit} onChange={(e) => setLimit(e.target.value)}
                className="w-full border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 focus:border-neutral-600 focus:outline-none" />
            </div>
          </div>
          <button onClick={() => import_.mutate()} disabled={import_.isPending}
            className="w-full border border-neutral-700 bg-neutral-800 py-1.5 text-[10px] tracking-wider text-neutral-400 hover:bg-neutral-700 transition-all disabled:opacity-50">
            {import_.isPending ? "IMPORTING..." : "IMPORT PHOTOS"}
          </button>
          {result && <p className="text-[10px] text-neutral-500">{result}</p>}
        </div>
      )}
    </div>
  );
}

function ActivityForm({ placeId, token, activityType, onDone }: { placeId: string; token: string; activityType: string; onDone: () => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [distance, setDistance] = useState("");
  const [duration, setDuration] = useState("");
  const [elevation, setElevation] = useState("");
  const [date, setDate] = useState("");
  const [notes, setNotes] = useState("");
  const [flightNo, setFlightNo] = useState("");
  const [lookingUp, setLookingUp] = useState(false);

  const create = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.post("/v1/activities", body, token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activities", placeId] });
      onDone();
    },
  });

  async function lookupFlight() {
    if (!flightNo) return;
    setLookingUp(true);
    try {
      const res = await api.get(`/v1/activities/lookup/flight?flight_number=${encodeURIComponent(flightNo)}`, token);
      if (res.ok) {
        const data = await res.json();
        if (data.name && data.name !== flightNo) setName(data.name);
      }
    } catch {}
    setLookingUp(false);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name) return;
    create.mutate({
      activity_type: activityType,
      name,
      distance_km: distance ? parseFloat(distance) : undefined,
      duration_minutes: duration ? parseFloat(duration) : undefined,
      elevation_gain: elevation ? parseFloat(elevation) : undefined,
      date: date || undefined,
      notes: notes || undefined,
      place_id: placeId,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="mt-2 mb-4 border border-neutral-800 p-3 space-y-2">
      {activityType === "flight" && (
        <div className="flex gap-2">
          <input type="text" placeholder="Flight number (e.g. LX1234)" value={flightNo} onChange={(e) => setFlightNo(e.target.value.toUpperCase())}
            className="flex-1 border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
          <button type="button" onClick={lookupFlight} disabled={lookingUp || !flightNo}
            className="shrink-0 text-[9px] tracking-wider text-neutral-600 hover:text-neutral-400 transition-all disabled:opacity-50">
            {lookingUp ? "..." : "LOOKUP"}
          </button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <input type="text" placeholder="Name" value={name} onChange={(e) => setName(e.target.value)}
          className="col-span-2 border-b border-neutral-800 bg-transparent px-0 pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" required />
        {["hike", "flight"].includes(activityType) && (
          <input type="number" step="any" placeholder="Distance km" value={distance} onChange={(e) => setDistance(e.target.value)}
            className="border-b border-neutral-800 bg-transparent px-0 pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
        )}
        {["hike", "dive", "flight"].includes(activityType) && (
          <input type="number" step="any" placeholder="Duration min" value={duration} onChange={(e) => setDuration(e.target.value)}
            className="border-b border-neutral-800 bg-transparent px-0 pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
        )}
        {activityType === "hike" && (
          <input type="number" step="any" placeholder="Elevation gain m" value={elevation} onChange={(e) => setElevation(e.target.value)}
            className="border-b border-neutral-800 bg-transparent px-0 pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
        )}
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
          className="border-b border-neutral-800 bg-transparent px-0 pb-1 text-xs text-neutral-300 focus:border-neutral-600 focus:outline-none" />
      </div>
      {activityType === "camping" && (
        <input type="text" placeholder="Notes" value={notes} onChange={(e) => setNotes(e.target.value)}
          className="w-full border-b border-neutral-800 bg-transparent px-0 pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
      )}
      <div className="flex gap-2">
        <button type="submit" disabled={create.isPending}
          className="flex-1 border border-neutral-700 bg-neutral-800 py-1.5 text-[10px] tracking-wider text-neutral-400 hover:bg-neutral-700 transition-all disabled:opacity-50">
          {create.isPending ? "SAVING..." : "SAVE"}
        </button>
        <button type="button" onClick={onDone}
          className="px-3 py-1.5 text-[10px] text-neutral-600 hover:text-neutral-400 transition-colors">CANCEL</button>
      </div>
    </form>
  );
}

export default function PlaceDetailPage() {
  const { token } = useAuth();
  const { placeId } = useParams({ from: "/places/$placeId" });
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [address, setAddress] = useState("");
  const [country, setCountry] = useState("");
  const [region, setRegion] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [elevation, setElevation] = useState("");
  const [timezone, setTimezone] = useState("");
  const [website, setWebsite] = useState("");
  const [phone, setPhone] = useState("");
  const [tags, setTags] = useState("");
  const [color, setColor] = useState("");
  const [addingActivity, setAddingActivity] = useState<string | null>(null);
  const [addingWildlife, setAddingWildlife] = useState(false);
  const [addingWeather, setAddingWeather] = useState(false);
  const [addingCost, setAddingCost] = useState(false);
  const [addingCompanion, setAddingCompanion] = useState(false);
  const [addingAccommodation, setAddingAccommodation] = useState(false);
  const [addingBucketItem, setAddingBucketItem] = useState(false);
  const [newCompanionName, setNewCompanionName] = useState("");
  const [newCompanionRel, setNewCompanionRel] = useState("");
  const [newCompanionEmail, setNewCompanionEmail] = useState("");
  const [newCompanionPhone, setNewCompanionPhone] = useState("");
  const [newCompanionNotes, setNewCompanionNotes] = useState("");
  const [newAccName, setNewAccName] = useState("");
  const [newAccAddress, setNewAccAddress] = useState("");
  const [newAccRating, setNewAccRating] = useState("");
  const [newAccPrice, setNewAccPrice] = useState("");
  const [newAccCheckIn, setNewAccCheckIn] = useState("");
  const [newAccCheckOut, setNewAccCheckOut] = useState("");
  const [newAccBookingUrl, setNewAccBookingUrl] = useState("");
  const [newAccBookingRef, setNewAccBookingRef] = useState("");
  const [newBucketName, setNewBucketName] = useState("");
  const [newBucketReason, setNewBucketReason] = useState("");
  const [newBucketPriority, setNewBucketPriority] = useState("3");

  const { data: place } = useQuery<PlaceRead>({
    queryKey: ["place", placeId],
    queryFn: () => api.get(`/v1/places/${placeId}`, token).then((r) => r.json()),
    enabled: !!token,
  });

  const { data: trips } = useQuery<TripSummary[]>({ queryKey: ["trips", placeId], queryFn: () => api.get(`/v1/trips?place_id=${placeId}`, token).then((r) => r.json()), enabled: !!token });
  const { data: journal } = useQuery<JournalEntry[]>({ queryKey: ["journal", placeId], queryFn: () => api.get(`/v1/journal?place_id=${placeId}`, token).then((r) => r.json()), enabled: !!token });
  const { data: activities } = useQuery<ActivityRead[]>({ queryKey: ["activities", placeId], queryFn: () => api.get(`/v1/activities?place_id=${placeId}`, token).then((r) => r.json()), enabled: !!token });
  const { data: wildlife } = useQuery<WildlifeSightingRead[]>({ queryKey: ["wildlife", placeId], queryFn: () => api.get(`/v1/wildlife?place_id=${placeId}`, token).then((r) => r.json()), enabled: !!token });
  const { data: weather } = useQuery<WeatherRecordRead[]>({ queryKey: ["weather", placeId], queryFn: () => api.get(`/v1/weather?place_id=${placeId}`, token).then((r) => r.json()), enabled: !!token });
  const { data: expenses } = useQuery<ExpenseRead[]>({ queryKey: ["expenses", placeId], queryFn: () => api.get(`/v1/expenses?place_id=${placeId}`, token).then((r) => r.json()), enabled: !!token });
  const { data: companions } = useQuery<CompanionRead[]>({ queryKey: ["companions", placeId], queryFn: () => api.get(`/v1/companions?place_id=${placeId}`, token).then((r) => r.json()), enabled: !!token });
  const { data: accommodations } = useQuery<AccommodationRead[]>({ queryKey: ["accommodations", placeId], queryFn: () => api.get(`/v1/accommodations?place_id=${placeId}`, token).then((r) => r.json()), enabled: !!token });
  const { data: bucketItems } = useQuery<BucketListItemRead[]>({ queryKey: ["bucket-list", placeId], queryFn: () => api.get(`/v1/bucket-list?place_id=${placeId}`, token).then((r) => r.json()), enabled: !!token });

  const updatePlace = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.patch(`/v1/places/${placeId}`, body, token),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["place", placeId] }); queryClient.invalidateQueries({ queryKey: ["places"] }); setEditing(false); },
  });

  const createCompanion = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.post("/v1/companions", body, token),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["companions", placeId] }); setAddingCompanion(false); setNewCompanionName(""); setNewCompanionRel(""); setNewCompanionEmail(""); setNewCompanionPhone(""); setNewCompanionNotes(""); },
  });

  const deleteCompanion = useMutation({
    mutationFn: (id: string) => api.delete(`/v1/companions/${id}`, token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["companions", placeId] }),
  });

  const createAccommodation = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.post("/v1/accommodations", body, token),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["accommodations", placeId] }); setAddingAccommodation(false); setNewAccName(""); setNewAccAddress(""); setNewAccRating(""); setNewAccPrice(""); setNewAccCheckIn(""); setNewAccCheckOut(""); setNewAccBookingUrl(""); setNewAccBookingRef(""); },
  });

  const deleteAccommodation = useMutation({
    mutationFn: (id: string) => api.delete(`/v1/accommodations/${id}`, token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["accommodations", placeId] }),
  });

  const createBucketItem = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.post("/v1/bucket-list", body, token),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["bucket-list", placeId] }); setAddingBucketItem(false); setNewBucketName(""); setNewBucketReason(""); setNewBucketPriority("3"); },
  });

  const toggleBucketItem = useMutation({
    mutationFn: ({ id, is_done }: { id: string; is_done: boolean }) => api.patch(`/v1/bucket-list/${id}`, { is_done }, token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["bucket-list", placeId] }),
  });

  const deleteBucketItem = useMutation({
    mutationFn: (id: string) => api.delete(`/v1/bucket-list/${id}`, token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["bucket-list", placeId] }),
  });

  const deletePlace = useMutation({
    mutationFn: () => api.delete(`/v1/places/${placeId}`, token),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["places"] }); navigate({ to: "/places" }); },
  });

  function startEdit() {
    if (!place) return;
    setName(place.name); setDescription(place.description ?? ""); setAddress(place.address ?? ""); setCountry(place.country ?? ""); setRegion(place.region ?? "");
    setLat(place.lat.toString()); setLng(place.lng.toString());
    setElevation(place.elevation?.toString() ?? ""); setTimezone(place.timezone ?? ""); setWebsite(place.website ?? ""); setPhone(place.phone ?? "");
    setTags(place.tags?.join(", ") ?? ""); setColor(place.color ?? "");
    setEditing(true);
  }

  function handleEdit(e: FormEvent) {
    e.preventDefault();
    updatePlace.mutate({
      name, description: description || null, address: address || null, country: country || null, region: region || null,
      lat: lat ? parseFloat(lat) : undefined, lng: lng ? parseFloat(lng) : undefined,
      elevation: elevation ? parseFloat(elevation) : null, timezone: timezone || null,
      website: website || null, phone: phone || null,
      tags: tags ? tags.split(",").map((t) => t.trim()).filter(Boolean) : null,
      color: color || null,
    });
  }

  if (!place) return <div className="flex h-full items-center justify-center text-xs text-neutral-700">Loading...</div>;

  const hikes = activities?.filter((a) => a.activity_type === "hike") ?? [];
  const dives = activities?.filter((a) => a.activity_type === "dive") ?? [];
  const camping = activities?.filter((a) => a.activity_type === "camping") ?? [];
  const flights = activities?.filter((a) => a.activity_type === "flight") ?? [];
  const otherActivities = activities?.filter((a) => !["hike", "dive", "camping", "flight"].includes(a.activity_type)) ?? [];
  const totalExpenses = expenses?.reduce((s, e) => s + e.amount, 0) ?? 0;

  return (
    <div className="mx-auto max-w-3xl h-full overflow-y-auto p-8">
      <Link to="/places" className="text-[10px] tracking-wider text-neutral-700 hover:text-neutral-500 transition-colors">← BACK TO PLACES</Link>

      <div className="mt-6 mb-10">
        {editing ? (
          <form onSubmit={handleEdit} className="space-y-4 border border-neutral-800 p-6">
            <div><p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">NAME</p><input type="text" value={name} onChange={(e) => setName(e.target.value)} className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-lg font-light text-neutral-100 focus:border-neutral-600 focus:outline-none" required /></div>
            <div className="grid grid-cols-2 gap-4">
              <div><p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">COUNTRY</p><input type="text" value={country} onChange={(e) => setCountry(e.target.value)} className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" /></div>
              <div><p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">REGION</p><input type="text" value={region} onChange={(e) => setRegion(e.target.value)} className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" /></div>
              <div className="col-span-2"><p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">ADDRESS</p><input type="text" value={address} onChange={(e) => setAddress(e.target.value)} className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" /></div>
              <div><p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">LATITUDE</p><input type="number" step="any" value={lat} onChange={(e) => setLat(e.target.value)} className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" /></div>
              <div><p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">LONGITUDE</p><input type="number" step="any" value={lng} onChange={(e) => setLng(e.target.value)} className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" /></div>
              <div><p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">ELEVATION (m)</p><input type="number" step="any" value={elevation} onChange={(e) => setElevation(e.target.value)} className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" /></div>
              <div><p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">TIMEZONE</p><input type="text" value={timezone} onChange={(e) => setTimezone(e.target.value)} placeholder="e.g. Europe/Zurich" className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" /></div>
              <div><p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">WEBSITE</p><input type="url" value={website} onChange={(e) => setWebsite(e.target.value)} className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" /></div>
              <div><p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">PHONE</p><input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" /></div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex-1"><p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">MAP DOT COLOUR</p>
                <div className="flex items-center gap-2">
                  <input type="color" value={color || "#3b82f6"} onChange={(e) => setColor(e.target.value)} className="h-8 w-8 cursor-pointer rounded border border-neutral-800 bg-transparent" />
                  <input type="text" value={color} onChange={(e) => setColor(e.target.value)} placeholder="#3b82f6" className="flex-1 border-b border-neutral-800 bg-transparent pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" />
                </div>
              </div>
            </div>
            <div><p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">TAGS (comma-separated)</p><input type="text" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="beach, hiking, diving" className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" /></div>
            <div><p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">NOTES</p><textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} className="w-full border border-neutral-800 bg-transparent px-3 py-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none resize-none" /></div>
            <div className="flex gap-3">
              <button type="submit" disabled={updatePlace.isPending} className="flex-1 border border-neutral-700 bg-neutral-800 py-2 text-xs tracking-[0.2em] text-neutral-400 hover:bg-neutral-700 hover:text-white transition-all disabled:opacity-50">{updatePlace.isPending ? "SAVING..." : "SAVE"}</button>
              <button type="button" onClick={() => setEditing(false)} className="border border-neutral-800 px-6 py-2 text-xs tracking-[0.2em] text-neutral-600 hover:text-neutral-400 transition-colors">CANCEL</button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-2xl font-thin tracking-[0.05em] text-neutral-100">{place.name}</h1>
                <p className="mt-1 text-xs text-neutral-600">
                  {[place.country, place.region].filter(Boolean).join(" · ")}
                  {place.elevation ? ` · ${place.elevation}m` : ""}
                  {" · "}{place.lat.toFixed(4)}, {place.lng.toFixed(4)}
                  {place.timezone ? ` · ${place.timezone}` : ""}
                </p>
                {place.address && <p className="mt-1 text-xs text-neutral-600">{place.address}</p>}
                {place.tags && place.tags.length > 0 && (
                  <div className="mt-2 flex gap-1.5 flex-wrap">
                    {place.tags.map((t) => (
                      <span key={t} className="border border-neutral-800 px-2 py-0.5 text-[9px] tracking-wider text-neutral-600">{t}</span>
                    ))}
                  </div>
                )}
                {(place.website || place.phone) && (
                  <div className="mt-2 flex gap-3 text-[10px] text-neutral-700">
                    {place.website && <span>{place.website}</span>}
                    {place.phone && <span>{place.phone}</span>}
                  </div>
                )}
              </div>
              <div className="flex gap-4">
                <button onClick={startEdit} className="text-[9px] tracking-wider text-neutral-700 hover:text-neutral-500 transition-colors">EDIT</button>
                <button onClick={() => { if (confirm("Delete this place?")) deletePlace.mutate(); }} className="text-[9px] tracking-wider text-neutral-700 hover:text-red-800 transition-colors">DELETE</button>
              </div>
            </div>
            {place.description && <p className="mt-4 text-sm leading-relaxed text-neutral-500 max-w-xl">{place.description}</p>}
          </>
        )}
      </div>

      <div className="space-y-8">
        <CollapsibleSection title="PHOTOS" count={undefined}>
          <PhotoGallery placeId={placeId} token={token!} />
          <ImmichImport placeId={placeId} token={token!} />
        </CollapsibleSection>

        <CollapsibleSection title="JOURNAL" count={journal?.length}>
          {journal?.length ? journal.map((e) => (
            <EntryCard key={e.id}>
              <p className="text-sm text-neutral-300">{e.title}</p>
              <p className="mt-1 text-xs text-neutral-600 line-clamp-2">{e.content}</p>
              <div className="flex gap-3 text-[10px] text-neutral-700">
                {e.date && <span>{new Date(e.date).toLocaleDateString("de-CH")}</span>}
                {e.mood && <span className="text-neutral-600">mood: {e.mood}</span>}
              </div>
            </EntryCard>
          )) : <Empty />}
        </CollapsibleSection>

        <CollapsibleSection title="TRIPS" count={trips?.length}>
          {trips?.length ? trips.map((t) => (
            <Link key={t.id} to="/trips/$tripId" params={{ tripId: t.id }} className="block border-l-2 border-neutral-800 pl-4 py-1 mb-2 hover:border-neutral-600 transition-colors">
              <p className="text-sm text-neutral-300">{t.title}</p>
              {t.start_date && <p className="text-[10px] text-neutral-700 mt-0.5">{new Date(t.start_date).toLocaleDateString("de-CH", { day: "numeric", month: "short" })}{t.end_date && ` — ${new Date(t.end_date).toLocaleDateString("de-CH", { day: "numeric", month: "short" })}`}</p>}
            </Link>
          )) : <Empty />}
        </CollapsibleSection>

        <CollapsibleSection title="COMPANIONS" count={companions?.length} onAdd={() => setAddingCompanion(!addingCompanion)} adding={addingCompanion}>
          {addingCompanion && (
            <div className="mt-2 mb-4 border border-neutral-800 p-3 space-y-2">
              <input type="text" placeholder="Name" value={newCompanionName} onChange={(e) => setNewCompanionName(e.target.value)}
                className="w-full border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
              <div className="grid grid-cols-2 gap-2">
                <input type="text" placeholder="Relationship" value={newCompanionRel} onChange={(e) => setNewCompanionRel(e.target.value)}
                  className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
                <input type="email" placeholder="Email" value={newCompanionEmail} onChange={(e) => setNewCompanionEmail(e.target.value)}
                  className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input type="tel" placeholder="Phone" value={newCompanionPhone} onChange={(e) => setNewCompanionPhone(e.target.value)}
                  className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
              </div>
              <textarea placeholder="Notes" value={newCompanionNotes} onChange={(e) => setNewCompanionNotes(e.target.value)} rows={2}
                className="w-full border border-neutral-800 bg-transparent px-2 py-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none resize-none" />
              <div className="flex gap-2">
                <button onClick={() => newCompanionName && createCompanion.mutate({
                  name: newCompanionName, relation: newCompanionRel || null,
                  email: newCompanionEmail || null, phone: newCompanionPhone || null,
                  notes: newCompanionNotes || null, place_id: placeId,
                })}
                  disabled={createCompanion.isPending || !newCompanionName}
                  className="flex-1 border border-neutral-700 bg-neutral-800 py-1.5 text-[10px] tracking-wider text-neutral-400 hover:bg-neutral-700 transition-all disabled:opacity-50">
                  {createCompanion.isPending ? "SAVING..." : "SAVE"}
                </button>
                <button type="button" onClick={() => setAddingCompanion(false)}
                  className="px-3 py-1.5 text-[10px] text-neutral-600 hover:text-neutral-400 transition-colors">CANCEL</button>
              </div>
            </div>
          )}
          {companions?.length ? companions.map((c) => (
            <EntryCard key={c.id}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-neutral-300">{c.name}</p>
                  {c.relation && <p className="text-[10px] text-neutral-600">{c.relation}</p>}
                  {(c.email || c.phone) && <p className="text-[10px] text-neutral-700">{c.email}{c.email && c.phone ? " · " : ""}{c.phone}</p>}
                  {c.notes && <p className="text-[10px] text-neutral-700 mt-0.5">{c.notes}</p>}
                </div>
                <button onClick={() => deleteCompanion.mutate(c.id)}
                  className="text-[9px] tracking-wider text-neutral-700 hover:text-red-800 transition-colors">DELETE</button>
              </div>
            </EntryCard>
          )) : <Empty />}
        </CollapsibleSection>

        <CollapsibleSection title="HIKES" count={hikes.length} onAdd={() => setAddingActivity(addingActivity === "hike" ? null : "hike")} adding={addingActivity === "hike"}>
          {addingActivity === "hike" && <ActivityForm placeId={placeId} token={token!} activityType="hike" onDone={() => setAddingActivity(null)} />}
          {hikes.length ? hikes.map((a) => (
            <EntryCard key={a.id}>
              <p className="text-sm text-neutral-300">{a.name}</p>
              <div className="flex gap-3 text-[10px] text-neutral-600">
                {a.distance_km && <span>{a.distance_km} km</span>}
                {a.duration_minutes && <span>{a.duration_minutes} min</span>}
                {a.elevation_gain && <span>+{a.elevation_gain}m</span>}
                {a.calories && <span>{a.calories} kcal</span>}
              </div>
            </EntryCard>
          )) : <Empty />}
        </CollapsibleSection>

        <CollapsibleSection title="DIVES" count={dives.length} onAdd={() => setAddingActivity(addingActivity === "dive" ? null : "dive")} adding={addingActivity === "dive"}>
          {addingActivity === "dive" && <ActivityForm placeId={placeId} token={token!} activityType="dive" onDone={() => setAddingActivity(null)} />}
          {dives.length ? dives.map((a) => (
            <EntryCard key={a.id}>
              <p className="text-sm text-neutral-300">{a.name}</p>
              {a.duration_minutes && <p className="text-[10px] text-neutral-600">{a.duration_minutes} min</p>}
            </EntryCard>
          )) : <Empty />}
        </CollapsibleSection>

        <CollapsibleSection title="CAMPING" count={camping.length} onAdd={() => setAddingActivity(addingActivity === "camping" ? null : "camping")} adding={addingActivity === "camping"}>
          {addingActivity === "camping" && <ActivityForm placeId={placeId} token={token!} activityType="camping" onDone={() => setAddingActivity(null)} />}
          {camping.length ? camping.map((a) => (
            <EntryCard key={a.id}>
              <p className="text-sm text-neutral-300">{a.name}</p>
              {a.notes && <p className="text-[10px] text-neutral-600">{a.notes}</p>}
            </EntryCard>
          )) : <Empty />}
        </CollapsibleSection>

        <CollapsibleSection title="FLIGHTS" count={flights.length} onAdd={() => setAddingActivity(addingActivity === "flight" ? null : "flight")} adding={addingActivity === "flight"}>
          {addingActivity === "flight" && <ActivityForm placeId={placeId} token={token!} activityType="flight" onDone={() => setAddingActivity(null)} />}
          {flights.length ? flights.map((a) => (
            <EntryCard key={a.id}>
              <p className="text-sm text-neutral-300">{a.name}</p>
              <div className="flex gap-3 text-[10px] text-neutral-600">
                {a.distance_km && <span>{a.distance_km} km</span>}
                {a.duration_minutes && <span>{a.duration_minutes} min</span>}
              </div>
            </EntryCard>
          )) : <Empty />}
        </CollapsibleSection>

        <CollapsibleSection title="WILDLIFE" count={wildlife?.length} onAdd={() => setAddingWildlife(!addingWildlife)} adding={addingWildlife}>
          {addingWildlife && <AddWildlifeForm placeId={placeId} token={token!} onDone={() => setAddingWildlife(false)} />}
          {wildlife?.length ? wildlife.map((w) => (
            <EntryCard key={w.id}>
              <p className="text-sm text-neutral-300">{w.species}</p>
              <div className="flex gap-3 text-[10px] text-neutral-600">
                {w.count && <span>×{w.count}</span>}
                {w.date && <span>{new Date(w.date).toLocaleDateString("de-CH")}</span>}
                {w.habitat && <span>{w.habitat}</span>}
              </div>
            </EntryCard>
          )) : <Empty />}
        </CollapsibleSection>

        <CollapsibleSection title="WEATHER" count={weather?.length} onAdd={() => setAddingWeather(!addingWeather)} adding={addingWeather}>
          {addingWeather && <AddWeatherForm placeId={placeId} token={token!} onDone={() => setAddingWeather(false)} />}
          {weather?.length ? weather.map((w) => (
            <EntryCard key={w.id}>
              <div className="flex gap-3 text-sm text-neutral-300">
                {w.temp_high && <span>{w.temp_high}°{w.temp_low ? `/${w.temp_low}°` : ""}</span>}
                {w.condition && <span className="text-[10px] text-neutral-600">{w.condition}</span>}
              </div>
              <div className="flex gap-3 text-[10px] text-neutral-700">
                {w.date && <span>{new Date(w.date).toLocaleDateString("de-CH")}</span>}
                {w.humidity && <span>{w.humidity}% humidity</span>}
                {w.wind_speed && <span>{w.wind_speed} km/h</span>}
                {w.feels_like && <span>feels like {w.feels_like}°</span>}
              </div>
            </EntryCard>
          )) : <Empty />}
        </CollapsibleSection>

        <CollapsibleSection title="ACCOMMODATION" count={accommodations?.length} onAdd={() => setAddingAccommodation(!addingAccommodation)} adding={addingAccommodation}>
          {addingAccommodation && (
            <div className="mt-2 mb-4 border border-neutral-800 p-3 space-y-2">
              <input type="text" placeholder="Name" value={newAccName} onChange={(e) => setNewAccName(e.target.value)}
                className="w-full border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
              <div className="grid grid-cols-2 gap-2">
                <input type="date" placeholder="Check-in" value={newAccCheckIn} onChange={(e) => setNewAccCheckIn(e.target.value)}
                  className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 focus:border-neutral-600 focus:outline-none" />
                <input type="date" placeholder="Check-out" value={newAccCheckOut} onChange={(e) => setNewAccCheckOut(e.target.value)}
                  className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 focus:border-neutral-600 focus:outline-none" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input type="number" step="0.01" placeholder="Price" value={newAccPrice} onChange={(e) => setNewAccPrice(e.target.value)}
                  className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
                <input type="number" min="1" max="5" placeholder="Rating" value={newAccRating} onChange={(e) => setNewAccRating(e.target.value)}
                  className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
                <input type="text" placeholder="Booking ref" value={newAccBookingRef} onChange={(e) => setNewAccBookingRef(e.target.value)}
                  className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
              </div>
              <input type="text" placeholder="Address" value={newAccAddress} onChange={(e) => setNewAccAddress(e.target.value)}
                className="w-full border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
              <input type="url" placeholder="Booking URL" value={newAccBookingUrl} onChange={(e) => setNewAccBookingUrl(e.target.value)}
                className="w-full border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
              <div className="flex gap-2">
                <button onClick={() => newAccName && createAccommodation.mutate({
                  name: newAccName, address: newAccAddress || null, check_in: newAccCheckIn || null,
                  check_out: newAccCheckOut || null, price: newAccPrice ? parseFloat(newAccPrice) : null,
                  rating: newAccRating ? parseInt(newAccRating) : null, booking_url: newAccBookingUrl || null,
                  booking_ref: newAccBookingRef || null, place_id: placeId,
                })}
                  disabled={createAccommodation.isPending || !newAccName}
                  className="flex-1 border border-neutral-700 bg-neutral-800 py-1.5 text-[10px] tracking-wider text-neutral-400 hover:bg-neutral-700 transition-all disabled:opacity-50">
                  {createAccommodation.isPending ? "SAVING..." : "SAVE"}
                </button>
                <button type="button" onClick={() => setAddingAccommodation(false)}
                  className="px-3 py-1.5 text-[10px] text-neutral-600 hover:text-neutral-400 transition-colors">CANCEL</button>
              </div>
            </div>
          )}
          {accommodations?.length ? accommodations.map((a) => (
            <EntryCard key={a.id}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-neutral-300">{a.name}</p>
                  <div className="flex gap-3 text-[10px] text-neutral-600">
                    {a.check_in && <span>{new Date(a.check_in).toLocaleDateString("de-CH")}{a.check_out ? ` — ${new Date(a.check_out).toLocaleDateString("de-CH")}` : ""}</span>}
                    {a.price && <span>{a.price.toFixed(2)} {a.currency}</span>}
                    {a.rating && <span>{'★'.repeat(a.rating)}{'☆'.repeat(5 - a.rating)}</span>}
                  </div>
                  {a.address && <p className="text-[10px] text-neutral-700">{a.address}</p>}
                  {a.booking_url && <a href={a.booking_url} target="_blank" rel="noopener noreferrer" className="text-[10px] text-neutral-600 hover:text-neutral-400 underline">{a.booking_ref || a.booking_url}</a>}
                </div>
                <button onClick={() => deleteAccommodation.mutate(a.id)}
                  className="text-[9px] tracking-wider text-neutral-700 hover:text-red-800 transition-colors">DELETE</button>
              </div>
            </EntryCard>
          )) : <Empty />}
        </CollapsibleSection>

        <CollapsibleSection title="COSTS" count={expenses?.length} onAdd={() => setAddingCost(!addingCost)} adding={addingCost}>
          {addingCost && <AddExpenseForm placeId={placeId} token={token!} onDone={() => setAddingCost(false)} />}
          {expenses?.length ? (
            <>
              {expenses.map((e) => (
                <EntryCard key={e.id}>
                  <div className="flex items-center gap-3">
                    <p className="w-14 text-right text-xs text-neutral-100 font-mono">{e.amount.toFixed(2)}</p>
                    <p className="text-[10px] text-neutral-600">{e.category ?? "—"}</p>
                    {e.description && <p className="text-[10px] text-neutral-700">{e.description}</p>}
                    {e.paid_by && <p className="text-[10px] text-neutral-700">({e.paid_by})</p>}
                  </div>
                  {e.date && <p className="text-[10px] text-neutral-700 mt-0.5">{new Date(e.date).toLocaleDateString("de-CH")}</p>}
                </EntryCard>
              ))}
              <p className="text-sm font-thin text-neutral-400 mt-2">Total: {totalExpenses.toFixed(2)} <span className="text-[10px] text-neutral-600">CHF</span></p>
            </>
          ) : <Empty />}
        </CollapsibleSection>

        <CollapsibleSection title="BUCKET LIST" count={bucketItems?.length} onAdd={() => setAddingBucketItem(!addingBucketItem)} adding={addingBucketItem}>
          {addingBucketItem && (
            <div className="mt-2 mb-4 border border-neutral-800 p-3 space-y-2">
              <input type="text" placeholder="What do you want to do?" value={newBucketName} onChange={(e) => setNewBucketName(e.target.value)}
                className="w-full border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
              <div className="grid grid-cols-2 gap-2">
                <input type="number" min="1" max="5" placeholder="Priority (1-5)" value={newBucketPriority} onChange={(e) => setNewBucketPriority(e.target.value)}
                  className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
              </div>
              <textarea placeholder="Why?" value={newBucketReason} onChange={(e) => setNewBucketReason(e.target.value)} rows={2}
                className="w-full border border-neutral-800 bg-transparent px-2 py-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none resize-none" />
              <div className="flex gap-2">
                <button onClick={() => newBucketName && createBucketItem.mutate({
                  name: newBucketName, reason: newBucketReason || null,
                  priority: parseInt(newBucketPriority) || 3, place_id: placeId,
                })}
                  disabled={createBucketItem.isPending || !newBucketName}
                  className="flex-1 border border-neutral-700 bg-neutral-800 py-1.5 text-[10px] tracking-wider text-neutral-400 hover:bg-neutral-700 transition-all disabled:opacity-50">
                  {createBucketItem.isPending ? "SAVING..." : "SAVE"}
                </button>
                <button type="button" onClick={() => setAddingBucketItem(false)}
                  className="px-3 py-1.5 text-[10px] text-neutral-600 hover:text-neutral-400 transition-colors">CANCEL</button>
              </div>
            </div>
          )}
          {bucketItems?.length ? bucketItems.map((b) => (
            <EntryCard key={b.id}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <button onClick={() => toggleBucketItem.mutate({ id: b.id, is_done: !b.is_done })}
                    className={`w-4 h-4 border ${b.is_done ? "bg-neutral-600 border-neutral-600" : "border-neutral-700"} flex items-center justify-center transition-colors`}>
                    {b.is_done && <span className="text-[8px] text-white">✓</span>}
                  </button>
                  <div>
                    <p className={`text-sm ${b.is_done ? "text-neutral-700 line-through" : "text-neutral-300"}`}>{b.name}</p>
                    <div className="flex gap-2 text-[10px] text-neutral-700">
                      {b.reason && <span>{b.reason}</span>}
                      <span className="text-neutral-600">P{b.priority}</span>
                      {b.done_date && <span>{new Date(b.done_date).toLocaleDateString("de-CH")}</span>}
                    </div>
                  </div>
                </div>
                <button onClick={() => deleteBucketItem.mutate(b.id)}
                  className="text-[9px] tracking-wider text-neutral-700 hover:text-red-800 transition-colors">DELETE</button>
              </div>
            </EntryCard>
          )) : <Empty />}
        </CollapsibleSection>

        {otherActivities.length > 0 && (
          <CollapsibleSection title="ACTIVITIES" count={otherActivities.length}>
            {otherActivities.map((a) => (
              <EntryCard key={a.id}>
                <p className="text-sm text-neutral-300">{a.name}</p>
                <p className="text-[10px] text-neutral-600 uppercase">{a.activity_type}</p>
              </EntryCard>
            ))}
          </CollapsibleSection>
        )}
      </div>
    </div>
  );
}
