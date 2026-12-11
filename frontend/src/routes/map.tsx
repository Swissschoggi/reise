import { useState, useCallback, useRef, type FormEvent } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { MapView, type MapViewHandle } from "@/components/map/MapView";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { PlaceSummary, PlaceRead, TripSummary, JournalEntry } from "@/lib/types";
import { CollapsibleSection, Empty, EntryCard } from "@/components/ui/InlineForms";

function PlaceDetail({ place, token, onClose }: { place: PlaceRead; token: string; onClose: () => void }) {
  const { data: trips } = useQuery<TripSummary[]>({
    queryKey: ["trips", place.id, place.country],
    queryFn: () => api.getJson(
      place.country ? `/v1/trips?country=${encodeURIComponent(place.country)}` : `/v1/trips?place_id=${place.id}`,
      token,
    ),
  });

  const { data: journalEntries } = useQuery<JournalEntry[]>({
    queryKey: ["journal", place.id],
    queryFn: () => api.getJson(`/v1/journal?place_id=${place.id}`, token),
  });

  return (
    <div className="pointer-events-auto h-full overflow-y-auto">
      <div className="flex items-center justify-between border-b border-neutral-800 p-5">
        <div>
          <h2 className="text-lg font-light tracking-wider text-neutral-100">{place.name}</h2>
          <p className="mt-0.5 text-[10px] tracking-wider text-neutral-600">
            {place.country}{place.region ? ` · ${place.region}` : ""}
            {place.elevation ? ` · ${place.elevation}m` : ""}
          </p>
        </div>
        <button onClick={onClose} className="text-neutral-600 hover:text-neutral-400 transition-colors text-xs tracking-widest">
          CLOSE
        </button>
      </div>
      <div className="space-y-6 p-5">
        {place.description && (
          <p className="text-sm leading-relaxed text-neutral-400">{place.description}</p>
        )}

        {trips && trips.length > 0 && (
          <div className="space-y-3">
            <p className="text-[10px] tracking-[0.2em] text-neutral-600">TRIPS</p>
            {trips.map((trip) => (
              <div key={trip.id} className="border-l-2 border-neutral-800 pl-3">
                <p className="text-sm text-neutral-300">{trip.title}</p>
                {trip.start_date && (
                  <p className="text-[10px] text-neutral-600 mt-0.5">
                    {new Date(trip.start_date).toLocaleDateString("de-CH", { day: "numeric", month: "short" })}
                    {trip.end_date && ` — ${new Date(trip.end_date).toLocaleDateString("de-CH", { day: "numeric", month: "short", year: "numeric" })}`}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {journalEntries && journalEntries.length > 0 && (
          <div className="space-y-3">
            <p className="text-[10px] tracking-[0.2em] text-neutral-600">JOURNAL</p>
            {journalEntries.map((entry) => (
              <div key={entry.id} className="border-l-2 border-neutral-800 pl-3">
                <p className="text-sm text-neutral-300">{entry.title}</p>
                <p className="text-xs text-neutral-600 mt-1 line-clamp-2">{entry.content}</p>
                {entry.date && (
                  <p className="text-[10px] text-neutral-700 mt-1">
                    {new Date(entry.date).toLocaleDateString("de-CH", { day: "numeric", month: "short", year: "numeric" })}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {(!trips || trips.length === 0) && (!journalEntries || journalEntries.length === 0) && (
          <p className="text-xs text-neutral-700 text-center py-8">Nothing logged here yet</p>
        )}
      </div>
    </div>
  );
}

interface ExtraItem {
  id: string;
  date?: string;
  species?: string;
  count?: number;
  temp_high?: number;
  temp_low?: number;
  condition?: string;
  amount?: number;
  category?: string;
  description?: string;
}

function WildlifeInline({ items, onAdd }: { items: ExtraItem[]; onAdd: (i: ExtraItem) => void }) {
  const [species, setSpecies] = useState("");
  const [count, setCount] = useState("");
  const [date, setDate] = useState("");
  const [open, setOpen] = useState(false);
  return (
    <CollapsibleSection title="WILDLIFE" count={items.length} onAdd={() => setOpen(!open)} adding={open}>
      {open && (
        <div className="mb-3 border border-neutral-800 p-3 space-y-2">
          <input type="text" placeholder="Species" value={species} onChange={(e) => setSpecies(e.target.value)}
            className="w-full border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
          <div className="grid grid-cols-2 gap-2">
            <input type="number" placeholder="Count" value={count} onChange={(e) => setCount(e.target.value)}
              className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
              className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 focus:border-neutral-600 focus:outline-none" />
          </div>
          <button type="button" onClick={() => { if (!species) return; onAdd({ id: crypto.randomUUID(), species, count: count ? parseInt(count) : undefined, date: date || undefined }); setSpecies(""); setCount(""); setDate(""); }}
            className="w-full border border-neutral-700 bg-neutral-800 py-1.5 text-[10px] tracking-wider text-neutral-400 hover:bg-neutral-700 transition-all">
            ADD WILDLIFE
          </button>
        </div>
      )}
      {items.length ? items.map((i) => (
        <EntryCard key={i.id}><p className="text-sm text-neutral-300">{i.species}{i.count ? ` ×${i.count}` : ""}</p></EntryCard>
      )) : <Empty />}
    </CollapsibleSection>
  );
}

function WeatherInline({ items, onAdd, lat, lng, token }: { items: ExtraItem[]; onAdd: (i: ExtraItem) => void; lat: number; lng: number; token: string }) {
  const [date, setDate] = useState("");
  const [tempHigh, setTempHigh] = useState("");
  const [tempLow, setTempLow] = useState("");
  const [condition, setCondition] = useState("");
  const [open, setOpen] = useState(false);
  const [fetching, setFetching] = useState(false);

  async function autoFill() {
    if (!date) return;
    setFetching(true);
    try {
      const res = await api.get(`/v1/weather/fetch?lat=${lat}&lng=${lng}&date=${date}`, token);
      if (res.ok) {
        const data = await res.json();
        if (data.temp_high != null) setTempHigh(data.temp_high.toString());
        if (data.temp_low != null) setTempLow(data.temp_low.toString());
        if (data.condition) setCondition(data.condition);
      }
    } catch {}
    setFetching(false);
  }

  return (
    <CollapsibleSection title="WEATHER" count={items.length} onAdd={() => setOpen(!open)} adding={open}>
      {open && (
        <div className="mb-3 border border-neutral-800 p-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
              className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 focus:border-neutral-600 focus:outline-none" />
            <input type="text" placeholder="Condition" value={condition} onChange={(e) => setCondition(e.target.value)}
              className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input type="number" step="any" placeholder="High °C" value={tempHigh} onChange={(e) => setTempHigh(e.target.value)}
              className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
            <input type="number" step="any" placeholder="Low °C" value={tempLow} onChange={(e) => setTempLow(e.target.value)}
              className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
          </div>
          {date && (
            <button type="button" onClick={autoFill} disabled={fetching}
              className="w-full border border-neutral-800 bg-transparent py-1 text-[10px] tracking-wider text-neutral-600 hover:text-neutral-400 transition-all disabled:opacity-50">
              {fetching ? "FETCHING..." : "AUTO-FILL WEATHER"}
            </button>
          )}
          <button type="button" onClick={() => { if (!date) return; onAdd({ id: crypto.randomUUID(), date, temp_high: tempHigh ? parseFloat(tempHigh) : undefined, temp_low: tempLow ? parseFloat(tempLow) : undefined, condition: condition || undefined }); setDate(""); setTempHigh(""); setTempLow(""); setCondition(""); }}
            className="w-full border border-neutral-700 bg-neutral-800 py-1.5 text-[10px] tracking-wider text-neutral-400 hover:bg-neutral-700 transition-all">
            ADD WEATHER
          </button>
        </div>
      )}
      {items.length ? items.map((i) => (
        <EntryCard key={i.id}><p className="text-sm text-neutral-300">{i.condition || "Weather"}{i.temp_high != null ? ` ${i.temp_high}°` : ""}{i.temp_low != null ? `/${i.temp_low}°` : ""}</p></EntryCard>
      )) : <Empty />}
    </CollapsibleSection>
  );
}

function CostInline({ items, onAdd }: { items: ExtraItem[]; onAdd: (i: ExtraItem) => void }) {
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [open, setOpen] = useState(false);
  return (
    <CollapsibleSection title="COSTS" count={items.length} onAdd={() => setOpen(!open)} adding={open}>
      {open && (
        <div className="mb-3 border border-neutral-800 p-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <input type="number" step="0.01" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)}
              className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
            <select value={category} onChange={(e) => setCategory(e.target.value)}
              className="border-b border-neutral-800 bg-neutral-950 pb-1 text-xs text-neutral-300 focus:border-neutral-600 focus:outline-none">
              <option value="">Category</option>
              <option value="food">Food</option><option value="transport">Transport</option><option value="accommodation">Accommodation</option><option value="activity">Activity</option><option value="shopping">Shopping</option><option value="other">Other</option>
            </select>
          </div>
          <input type="text" placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)}
            className="w-full border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
          <button type="button" onClick={() => { if (!amount) return; onAdd({ id: crypto.randomUUID(), amount: parseFloat(amount), category: category || undefined, description: description || undefined }); setAmount(""); setCategory(""); setDescription(""); }}
            className="w-full border border-neutral-700 bg-neutral-800 py-1.5 text-[10px] tracking-wider text-neutral-400 hover:bg-neutral-700 transition-all">
            ADD COST
          </button>
        </div>
      )}
      {items.length ? items.map((i) => (
        <EntryCard key={i.id}><p className="text-sm text-neutral-300">{i.amount?.toFixed(2)} CHF{i.category ? ` (${i.category})` : ""}</p></EntryCard>
      )) : <Empty />}
    </CollapsibleSection>
  );
}

function CreatePlace({ lat, lng, token, onClose }: { lat: number; lng: number; token: string; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [country, setCountry] = useState("");
  const [description, setDescription] = useState("");
  const [wildlifeItems, setWildlifeItems] = useState<ExtraItem[]>([]);
  const [weatherItems, setWeatherItems] = useState<ExtraItem[]>([]);
  const [costItems, setCostItems] = useState<ExtraItem[]>([]);


  const createPlace = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.postJson("/v1/places", body, token),
    onSuccess: async (place) => {
      const promises: Promise<unknown>[] = [];
      for (const w of wildlifeItems) {
        promises.push(api.post("/v1/wildlife", { species: w.species, count: w.count, date: w.date, place_id: place.id }, token));
      }
      for (const w of weatherItems) {
        promises.push(api.post("/v1/weather", { date: w.date, temp_high: w.temp_high, temp_low: w.temp_low, condition: w.condition, place_id: place.id }, token));
      }
      for (const c of costItems) {
        promises.push(api.post("/v1/expenses", { amount: c.amount, description: c.description, category: c.category, place_id: place.id }, token));
      }
      await Promise.all(promises);
      queryClient.invalidateQueries({ queryKey: ["places"] });
      queryClient.invalidateQueries({ queryKey: ["timeline"] });
      onClose();
    },
  });

  async function detectCountry() {
    try {
      const res = await api.get(`/v1/geocode/reverse?lat=${lat}&lng=${lng}`, token);
      if (res.ok) {
        const data = await res.json();
        if (data.country) setCountry(data.country);
      }
    } catch {}
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name) return;
    if (!country) await detectCountry();
    createPlace.mutate({
      name,
      slug: name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, ""),
      lat,
      lng,
      country: country || undefined,
      description: description || undefined,
    });
  }

  return (
    <div className="pointer-events-auto h-full overflow-y-auto">
      <div className="flex items-center justify-between border-b border-neutral-800 p-5">
        <p className="text-xs tracking-[0.2em] text-neutral-500">NEW PLACE</p>
        <button onClick={onClose} className="text-neutral-600 hover:text-neutral-400 transition-colors text-xs tracking-widest">
          CANCEL
        </button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-5 p-5">
        <div>
          <input
            type="text"
            placeholder="Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-lg font-light text-neutral-100 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none"
            required
          />
        </div>
        <div className="flex gap-2 items-end">
          <div className="flex-1">
            <input
              type="text"
              placeholder="Country (auto-detected)"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none"
            />
          </div>
          <button type="button" onClick={detectCountry}
            className="shrink-0 pb-2 text-[9px] tracking-wider text-neutral-600 hover:text-neutral-400 transition-colors">
            AUTO
          </button>
        </div>
        <div>
          <textarea
            placeholder="Notes"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full border border-neutral-800 bg-transparent px-3 py-2 text-sm text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none resize-none"
          />
        </div>
        <p className="text-[10px] text-neutral-700">
          {lat.toFixed(4)}, {lng.toFixed(4)}
        </p>

        <WildlifeInline items={wildlifeItems} onAdd={(i) => setWildlifeItems([...wildlifeItems, i])} />
        <WeatherInline items={weatherItems} onAdd={(i) => setWeatherItems([...weatherItems, i])} lat={lat} lng={lng} token={token} />
        <CostInline items={costItems} onAdd={(i) => setCostItems([...costItems, i])} />

        <button
          type="submit"
          disabled={createPlace.isPending}
          className="w-full border border-neutral-700 bg-neutral-800 py-3 text-xs tracking-[0.2em] text-neutral-400 hover:bg-neutral-700 hover:text-white transition-all disabled:opacity-50"
        >
          {createPlace.isPending ? "SAVING..." : "SAVE PLACE"}
        </button>
      </form>
    </div>
  );
}

export default function MapPage() {
  const { token } = useAuth();
  const mapRef = useRef<MapViewHandle>(null);
  const [selectedPlace, setSelectedPlace] = useState<PlaceRead | null>(null);
  const [createPos, setCreatePos] = useState<{ lat: number; lng: number } | null>(null);
  const [showList, setShowList] = useState(true);

  const { data: places } = useQuery<PlaceSummary[]>({
    queryKey: ["places"],
    queryFn: () => api.getJson("/v1/places", token),
    enabled: !!token,
  });

  const handlePlaceClick = useCallback(async (place: PlaceSummary) => {
    setCreatePos(null);
    mapRef.current?.flyTo(place.lat, place.lng);
    const res = await api.get(`/v1/places/${place.id}`, token);
    if (res.ok) {
      setSelectedPlace(await res.json());
    }
  }, [token]);

  const handleMapClick = useCallback((lat: number, lng: number) => {
    setSelectedPlace(null);
    setCreatePos({ lat, lng });
  }, []);

  const panel = selectedPlace || createPos;

  return (
    <div className="flex h-full">
      {showList && (
        <aside className="w-72 shrink-0 border-r border-neutral-900 overflow-y-auto bg-neutral-950/80">
          <div className="p-4">
            <div className="flex items-center justify-between mb-4">
              <p className="text-[10px] tracking-[0.2em] text-neutral-600">PLACES</p>
              <button onClick={() => setShowList(false)} className="text-[10px] text-neutral-700 hover:text-neutral-500 transition-colors">
                HIDE
              </button>
            </div>
            <div className="space-y-1">
              {places?.map((place) => (
                <button
                  key={place.id}
                  onClick={() => handlePlaceClick(place)}
                  className={`block w-full text-left px-3 py-2 text-sm transition-colors rounded ${
                    selectedPlace?.id === place.id
                      ? "bg-neutral-800 text-neutral-200"
                      : "text-neutral-500 hover:text-neutral-300 hover:bg-neutral-900"
                  }`}
                >
                  <span className="block leading-tight">{place.name}</span>
                  <span className="block text-[10px] text-neutral-700 mt-0.5">
                    {[place.country, place.region].filter(Boolean).join(" · ") || "—"}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </aside>
      )}

      <div className="flex-1 relative">
        {!showList && (
          <button onClick={() => setShowList(true)}
            className="absolute top-3 left-3 z-10 border border-neutral-800 bg-neutral-950/80 px-3 py-1.5 text-[10px] tracking-wider text-neutral-500 hover:text-neutral-300 transition-colors">
            SHOW LIST
          </button>
        )}

        <MapView
          ref={mapRef}
          places={places}
          selectedPlaceId={selectedPlace?.id}
          onPlaceClick={handlePlaceClick}
          onMapClick={handleMapClick}
        />

        {panel && (
          <>
            <div className="absolute inset-0 z-10" onClick={() => { setSelectedPlace(null); setCreatePos(null); }} />
            <div className="absolute bottom-0 left-0 right-0 z-20 animate-slide-up">
              <div
                className="mx-auto max-w-md bg-neutral-950/90 backdrop-blur-xl border-t border-neutral-800 shadow-2xl"
                style={{ maxHeight: "50vh" }}
                onClick={(e) => e.stopPropagation()}
              >
                {selectedPlace && (
                  <PlaceDetail place={selectedPlace} token={token!} onClose={() => setSelectedPlace(null)} />
                )}
                {createPos && (
                  <CreatePlace lat={createPos.lat} lng={createPos.lng} token={token!} onClose={() => setCreatePos(null)} />
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
