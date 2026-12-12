import { useState, type FormEvent } from "react";
import { useParams, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { TripItinerary } from "@/components/trip/TripItinerary";
import { TripBookings } from "@/components/trip/TripBookings";
import { TripDocuments } from "@/components/trip/TripDocuments";
import { TripTours } from "@/components/trip/TripTours";
import { TripAssistant } from "@/components/trip/TripAssistant";
import { TripCosts } from "@/components/trip/TripCosts";
import { TripPacking } from "@/components/trip/TripPacking";
import type { TripRead, PlaceRead, PlaceSummary, JournalEntry, ActivityRead, MediaItem, AccommodationRead, GearItemRead } from "@/lib/types";

export default function TripDetailPage() {
  const { token } = useAuth();
  const { tripId } = useParams({ from: "/trips/$tripId" });
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editStart, setEditStart] = useState("");
  const [editEnd, setEditEnd] = useState("");
  const [editBudget, setEditBudget] = useState("");
  const [editCurrency, setEditCurrency] = useState("CHF");
  const [editRating, setEditRating] = useState("");
  const [editCountry, setEditCountry] = useState("");
  const [copied, setCopied] = useState(false);

  const { data: trip } = useQuery<TripRead>({
    queryKey: ["trip", tripId],
    queryFn: () => api.getJson(`/v1/trips/${tripId}`, token),
    enabled: !!token,
  });

  const { data: place } = useQuery<PlaceRead>({
    queryKey: ["place", trip?.place_id],
    queryFn: () => api.getJson(`/v1/places/${trip!.place_id}`, token),
    enabled: !!token && !!trip?.place_id,
  });

  const { data: places } = useQuery<PlaceSummary[]>({
    queryKey: ["places"],
    queryFn: () => api.getJson("/v1/places", token),
    enabled: !!token,
  });

  const { data: journal } = useQuery<JournalEntry[]>({
    queryKey: ["journal", tripId],
    queryFn: () => api.getJson(`/v1/journal?trip_id=${tripId}`, token),
    enabled: !!token,
  });

  const { data: activities } = useQuery<ActivityRead[]>({
    queryKey: ["activities", tripId],
    queryFn: () => api.getJson(`/v1/activities?trip_id=${tripId}`, token),
    enabled: !!token,
  });

  const { data: media } = useQuery<MediaItem[]>({
    queryKey: ["media", tripId],
    queryFn: () => api.getJson(`/v1/media?trip_id=${tripId}`, token),
    enabled: !!token,
  });

  const { data: accommodations } = useQuery<AccommodationRead[]>({
    queryKey: ["accommodations", tripId],
    queryFn: () => api.getJson(`/v1/accommodations?trip_id=${tripId}`, token),
    enabled: !!token,
  });

  const { data: gear } = useQuery<GearItemRead[]>({
    queryKey: ["gear", tripId],
    queryFn: () => api.getJson(`/v1/gear?trip_id=${tripId}`, token),
    enabled: !!token,
  });

  const updateTrip = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.patch(`/v1/trips/${tripId}`, body, token),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["trip", tripId] }); setEditing(false); },
  });

  const deleteTrip = useMutation({
    mutationFn: () => api.delete(`/v1/trips/${tripId}`, token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trips"] });
      navigate({ to: "/trips" });
    },
  });

  const shareTrip = useMutation({
    mutationFn: () => api.postJson(`/v1/trips/${tripId}/share`, {}, token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["trip", tripId] }),
  });

  const unshareTrip = useMutation({
    mutationFn: () => api.delete(`/v1/trips/${tripId}/share`, token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["trip", tripId] }),
  });

  async function copyShareLink() {
    if (!trip?.share_token) return;
    const url = `${window.location.origin}/share/${trip.share_token}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Share link", url);
    }
  }

  function startEdit() {
    if (!trip) return;
    setEditTitle(trip.title); setEditNotes(trip.notes ?? ""); setEditStart(trip.start_date ?? ""); setEditEnd(trip.end_date ?? "");
    setEditBudget(trip.budget?.toString() ?? ""); setEditCurrency(trip.currency); setEditRating(trip.rating?.toString() ?? "");
    setEditCountry(trip.country ?? "");
    setEditing(true);
  }

  function handleEdit(e: FormEvent) {
    e.preventDefault();
    updateTrip.mutate({
      title: editTitle, notes: editNotes || null, start_date: editStart || null, end_date: editEnd || null,
      country: editCountry || null,
      budget: editBudget ? parseFloat(editBudget) : null, currency: editCurrency,
      rating: editRating ? parseInt(editRating) : null,
    });
  }

  if (!trip) return <div className="flex h-full items-center justify-center text-xs text-neutral-700">Loading...</div>;

  return (
    <div className="mx-auto max-w-3xl h-full overflow-y-auto p-8">
      <Link to="/trips" className="text-[10px] tracking-wider text-neutral-700 hover:text-neutral-500 transition-colors">
        ← BACK TO TRIPS
      </Link>

      <div className="mt-6 mb-10">
        {editing ? (
          <form onSubmit={handleEdit} className="space-y-4 border border-neutral-800 p-6">
            <div>
              <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">TITLE</p>
              <input type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)}
                className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-lg font-light text-neutral-100 focus:border-neutral-600 focus:outline-none" required />
            </div>
            <div>
              <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">COUNTRY</p>
              <input type="text" value={editCountry} onChange={(e) => setEditCountry(e.target.value)}
                placeholder="e.g. Indonesia"
                className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">START DATE</p>
                <input type="date" value={editStart} onChange={(e) => setEditStart(e.target.value)}
                  className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" />
              </div>
              <div>
                <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">END DATE</p>
                <input type="date" value={editEnd} onChange={(e) => setEditEnd(e.target.value)}
                  className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" />
              </div>
            </div>
            <div className="grid grid-cols-3 gap-4">
              <div>
                <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">BUDGET</p>
                <input type="number" step="0.01" value={editBudget} onChange={(e) => setEditBudget(e.target.value)}
                  className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" />
              </div>
              <div>
                <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">CURRENCY</p>
                <input type="text" value={editCurrency} onChange={(e) => setEditCurrency(e.target.value.toUpperCase())} maxLength={3}
                  className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" />
              </div>
              <div>
                <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">RATING (1-5)</p>
                <input type="number" min="1" max="5" value={editRating} onChange={(e) => setEditRating(e.target.value)}
                  className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" />
              </div>
            </div>
            <div>
              <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">NOTES</p>
              <textarea value={editNotes} onChange={(e) => setEditNotes(e.target.value)} rows={3}
                className="w-full border border-neutral-800 bg-transparent px-3 py-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none resize-none" />
            </div>
            <div className="flex gap-3">
              <button type="submit" disabled={updateTrip.isPending}
                className="flex-1 border border-neutral-700 bg-neutral-800 py-2 text-xs tracking-[0.2em] text-neutral-400 hover:bg-neutral-700 hover:text-white transition-all disabled:opacity-50">
                {updateTrip.isPending ? "SAVING..." : "SAVE"}
              </button>
              <button type="button" onClick={() => setEditing(false)}
                className="border border-neutral-800 px-6 py-2 text-xs tracking-[0.2em] text-neutral-600 hover:text-neutral-400 transition-colors">CANCEL</button>
            </div>
          </form>
        ) : (
          <>
            <div className="flex items-start justify-between">
              <h1 className="text-2xl font-thin tracking-[0.05em] text-neutral-100">{trip.title}</h1>
              <div className="flex gap-4">
                <TripAssistant tripId={tripId} token={token} />
                {trip.share_token ? (
                  <>
                    <button onClick={copyShareLink}
                      className="text-[9px] tracking-wider text-neutral-700 hover:text-neutral-500 transition-colors">
                      {copied ? "COPIED" : "COPY LINK"}
                    </button>
                    <button onClick={() => unshareTrip.mutate()}
                      className="text-[9px] tracking-wider text-neutral-700 hover:text-neutral-500 transition-colors">UNSHARE</button>
                  </>
                ) : (
                  <button onClick={() => shareTrip.mutate()}
                    className="text-[9px] tracking-wider text-neutral-700 hover:text-neutral-500 transition-colors">SHARE</button>
                )}
                <Link to="/trips/$tripId/print" params={{ tripId }}
                  className="text-[9px] tracking-wider text-neutral-700 hover:text-neutral-500 transition-colors">PDF</Link>
                <button onClick={startEdit}
                  className="text-[9px] tracking-wider text-neutral-700 hover:text-neutral-500 transition-colors">EDIT</button>
              <button onClick={() => { if (confirm("Delete this trip?")) deleteTrip.mutate(); }}
                className="text-[9px] tracking-wider text-neutral-700 hover:text-red-800 transition-colors">DELETE</button>
              </div>
            </div>
            {trip.country && (
              <p className="mt-1 text-xs tracking-wide text-neutral-500">{trip.country}</p>
            )}
            {place && (
              <Link to="/places/$placeId" params={{ placeId: place.id }}
                className="mt-1 block text-xs text-neutral-600 hover:text-neutral-400 transition-colors">
                {place.name} · {[place.country, place.region].filter(Boolean).join(" ")}
              </Link>
            )}
            {trip.start_date && (
              <p className="mt-2 text-xs text-neutral-700">
                {new Date(trip.start_date).toLocaleDateString("de-CH", { day: "numeric", month: "long", year: "numeric" })}
                {trip.end_date && ` — ${new Date(trip.end_date).toLocaleDateString("de-CH", { day: "numeric", month: "long", year: "numeric" })}`}
              </p>
            )}
            <div className="mt-2 flex gap-4 text-[10px] text-neutral-600">
              {trip.budget != null && <span>Budget: {trip.budget.toFixed(2)} {trip.currency}</span>}
              {trip.rating != null && <span>{'★'.repeat(trip.rating)}{'☆'.repeat(5 - trip.rating)}</span>}
            </div>
            {trip.notes && (
              <p className="mt-4 text-sm leading-relaxed text-neutral-500 max-w-xl">{trip.notes}</p>
            )}
          </>
        )}
      </div>

      <div className="space-y-10">
        <TripItinerary
          tripId={tripId}
          startDate={trip.start_date}
          endDate={trip.end_date}
          places={Array.isArray(places) ? places : []}
          token={token}
        />

        <TripCosts
          tripId={tripId}
          placeId={trip.place_id}
          currency={trip.currency}
          token={token}
        />

        <TripBookings tripId={tripId} currency={trip.currency} token={token} />

        <TripDocuments tripId={tripId} token={token} />

        <TripTours tripId={tripId} token={token} />

        <TripPacking tripId={tripId} token={token} />

        {media && media.length > 0 && (
          <section>
            <h2 className="mb-4 text-xs tracking-[0.2em] text-neutral-600">PHOTOS</h2>
            <div className="grid grid-cols-3 gap-2">
              {media.map((m) => (
                <div key={m.id} className="aspect-square overflow-hidden rounded-md border border-neutral-800">
                  <img src={`/${m.file_key}`} alt={m.filename} className="h-full w-full object-cover" />
                </div>
              ))}
            </div>
          </section>
        )}

        {accommodations && accommodations.length > 0 && (
          <section>
            <h2 className="mb-4 text-xs tracking-[0.2em] text-neutral-600">ACCOMMODATION</h2>
            <div className="space-y-3">
              {accommodations.map((a) => (
                <div key={a.id} className="border-l-2 border-neutral-800 pl-4 py-1">
                  <p className="text-sm text-neutral-300">{a.name}</p>
                  <div className="flex gap-3 text-[10px] text-neutral-600">
                    {a.check_in && <span>{new Date(a.check_in).toLocaleDateString("de-CH")}{a.check_out ? ` — ${new Date(a.check_out).toLocaleDateString("de-CH")}` : ""}</span>}
                    {a.price && <span>{a.price.toFixed(2)} {a.currency}</span>}
                    {a.rating && <span>{'★'.repeat(a.rating)}</span>}
                  </div>
                  {a.address && <p className="text-[10px] text-neutral-700">{a.address}</p>}
                </div>
              ))}
            </div>
          </section>
        )}

        {journal && (
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xs tracking-[0.2em] text-neutral-600">JOURNAL</h2>
              <Link to="/journal" className="text-[10px] tracking-wider text-neutral-700 hover:text-neutral-500">+ ADD</Link>
            </div>
            {journal.length === 0 ? (
              <p className="text-xs text-neutral-800">No journal entries for this trip</p>
            ) : (
              <div className="space-y-4">
                {journal.map((entry) => (
                  <div key={entry.id} className="border-l-2 border-neutral-800 pl-4">
                    <p className="text-sm text-neutral-300">{entry.title}</p>
                    <p className="mt-1 text-xs text-neutral-600 line-clamp-3">{entry.content}</p>
                    <div className="flex gap-3 text-[10px] text-neutral-700">
                      {entry.date && <span>{new Date(entry.date).toLocaleDateString("de-CH", { day: "numeric", month: "short" })}</span>}
                      {entry.mood && <span className="text-neutral-600">mood: {entry.mood}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {activities && (
          <section>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xs tracking-[0.2em] text-neutral-600">ACTIVITIES</h2>
            </div>
            {activities.length === 0 ? (
              <p className="text-xs text-neutral-800">No activities logged for this trip</p>
            ) : (
              <div className="space-y-3">
                {activities.map((act) => (
                  <div key={act.id} className="flex items-center gap-4 border-l-2 border-neutral-800 pl-4 py-1">
                    <p className="text-sm text-neutral-300">{act.name}</p>
                    <p className="text-[10px] text-neutral-600 uppercase">{act.activity_type}</p>
                    {act.distance_km && <p className="text-[10px] text-neutral-700">{act.distance_km} km</p>}
                    {act.duration_minutes && <p className="text-[10px] text-neutral-700">{act.duration_minutes} min</p>}
                    {act.elevation_gain && <p className="text-[10px] text-neutral-700">+{act.elevation_gain}m</p>}
                    {act.calories && <p className="text-[10px] text-neutral-700">{act.calories} kcal</p>}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {gear && gear.length > 0 && (
          <section>
            <h2 className="mb-4 text-xs tracking-[0.2em] text-neutral-600">GEAR</h2>
            <div className="space-y-2">
              {gear.map((g) => (
                <div key={g.id} className="flex items-center gap-3 border-l-2 border-neutral-800 pl-4 py-1">
                  <span className={`w-3 h-3 rounded-full ${g.is_packed ? "bg-green-900" : "bg-neutral-800"}`} />
                  <p className="text-sm text-neutral-300">{g.name}</p>
                  {g.brand && <p className="text-[10px] text-neutral-600">{g.brand}{g.model ? ` ${g.model}` : ""}</p>}
                  {g.weight_grams && <p className="text-[10px] text-neutral-700">{g.weight_grams}g</p>}
                  {g.category && <p className="text-[10px] text-neutral-600 uppercase">{g.category}</p>}
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
