import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { PlaceSummary } from "@/lib/types";
import { CollapsibleSection, Empty, EntryCard } from "@/components/ui/InlineForms";
import { AddressAutocomplete } from "@/components/ui/AddressAutocomplete";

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

function ExtraSection({ title, items, children, open, onToggle }: {
  title: string; items: ExtraItem[]; children: React.ReactNode; open: boolean; onToggle: () => void;
}) {
  return (
    <CollapsibleSection title={title} count={items.length} onAdd={onToggle} adding={open}>
      {children}
      {items.length ? items.map((i) => (
        <EntryCard key={i.id}>
          <p className="text-sm text-neutral-300">
            {i.species ? `${i.species}${i.count ? ` ×${i.count}` : ""}` : ""}
            {i.condition ? `${i.condition}${i.temp_high != null ? ` ${i.temp_high}°` : ""}${i.temp_low != null ? `/${i.temp_low}°` : ""}` : ""}
            {i.amount != null ? `${i.amount.toFixed(2)} CHF${i.category ? ` (${i.category})` : ""}` : ""}
          </p>
        </EntryCard>
      )) : <Empty />}
    </CollapsibleSection>
  );
}

export default function PlacesPage() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [country, setCountry] = useState("");
  const [region, setRegion] = useState("");
  const [elevation, setElevation] = useState("");
  const [description, setDescription] = useState("");

  const [showWildlife, setShowWildlife] = useState(false);
  const [showWeather, setShowWeather] = useState(false);
  const [showCosts, setShowCosts] = useState(false);
  const [wildlifeItems, setWildlifeItems] = useState<ExtraItem[]>([]);
  const [weatherItems, setWeatherItems] = useState<ExtraItem[]>([]);
  const [costItems, setCostItems] = useState<ExtraItem[]>([]);

  const { data: places } = useQuery<PlaceSummary[]>({
    queryKey: ["places", search],
    queryFn: () => {
      const params = search ? `?q=${encodeURIComponent(search)}` : "";
      return api.get(`/v1/places${params}`, token).then((r) => r.json());
    },
    enabled: !!token,
  });

  const createPlace = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.post("/v1/places", body, token),
    onSuccess: async (res) => {
      const place = await res.json();
      const promises: Promise<unknown>[] = [];
      for (const w of wildlifeItems) promises.push(api.post("/v1/wildlife", { species: w.species, count: w.count, date: w.date, place_id: place.id }, token));
      for (const w of weatherItems) promises.push(api.post("/v1/weather", { date: w.date, temp_high: w.temp_high, temp_low: w.temp_low, condition: w.condition, place_id: place.id }, token));
      for (const c of costItems) promises.push(api.post("/v1/expenses", { amount: c.amount, description: c.description, category: c.category, place_id: place.id }, token));
      await Promise.all(promises);
      queryClient.invalidateQueries({ queryKey: ["places"] });
      queryClient.invalidateQueries({ queryKey: ["timeline"] });
      setShowCreate(false);
      setName(""); setLat(""); setLng(""); setCountry(""); setRegion(""); setElevation(""); setDescription("");
      setWildlifeItems([]); setWeatherItems([]); setCostItems([]);
    },
  });

  async function detectCountry() {
    if (!lat || !lng) return;
    try {
      const res = await api.get(`/v1/geocode/reverse?lat=${lat}&lng=${lng}`, token);
      if (res.ok) {
        const data = await res.json();
        if (data.country) setCountry(data.country);
        if (data.region && !region) setRegion(data.region);
      }
    } catch {}
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name || !lat || !lng) return;
    createPlace.mutate({
      name,
      slug: name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, ""),
      lat: parseFloat(lat),
      lng: parseFloat(lng),
      country: country || undefined,
      region: region || undefined,
      elevation: elevation ? parseFloat(elevation) : undefined,
      description: description || undefined,
    });
  }

  return (
    <div className="mx-auto max-w-4xl h-full overflow-y-auto p-8">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-lg font-light tracking-[0.15em] text-neutral-100">Places</h1>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="border border-neutral-800 px-4 py-2 text-[10px] tracking-[0.15em] text-neutral-500 hover:border-neutral-600 hover:text-neutral-300 transition-all"
        >
          {showCreate ? "CANCEL" : "+ NEW"}
        </button>
      </div>

      {showCreate && (
        <form onSubmit={handleSubmit} className="mb-8 border border-neutral-800 p-6 space-y-4">
          <div>
            <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">ADDRESS</p>
            <AddressAutocomplete
              onSelect={(s) => { setLat(s.lat.toString()); setLng(s.lng.toString()); setCountry(s.country ?? ""); setRegion(s.region ?? ""); }}
              placeholder="Search for a place..."
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">NAME</p>
              <input type="text" value={name} onChange={(e) => setName(e.target.value)}
                className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" required />
            </div>
            <div>
              <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">COUNTRY</p>
              <div className="flex gap-2">
                <input type="text" value={country} onChange={(e) => setCountry(e.target.value)}
                  className="flex-1 border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
                <button type="button" onClick={detectCountry}
                  className="shrink-0 text-[9px] tracking-wider text-neutral-600 hover:text-neutral-400 transition-colors">
                  AUTO
                </button>
              </div>
            </div>
            <div>
              <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">LATITUDE</p>
              <input type="number" step="any" value={lat} onChange={(e) => setLat(e.target.value)}
                className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" required />
            </div>
            <div>
              <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">LONGITUDE</p>
              <input type="number" step="any" value={lng} onChange={(e) => setLng(e.target.value)}
                className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" required />
            </div>
            <div>
              <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">REGION</p>
              <input type="text" value={region} onChange={(e) => setRegion(e.target.value)}
                className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
            </div>
            <div>
              <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">ELEVATION (m)</p>
              <input type="number" step="any" value={elevation} onChange={(e) => setElevation(e.target.value)}
                className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
            </div>
          </div>
          <div>
            <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">NOTES</p>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)}
              rows={2} className="w-full border border-neutral-800 bg-transparent px-3 py-2 text-sm text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none resize-none" />
          </div>

          <ExtraSection title="WILDLIFE" items={wildlifeItems} open={showWildlife} onToggle={() => setShowWildlife(!showWildlife)}>
            {showWildlife && (
              <div className="mb-3 border border-neutral-800 p-3 space-y-2">
                <input type="text" placeholder="Species" className="w-full border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none"
                  onChange={(e) => { const v = e.target.value; document.getElementById("wl-species")?.setAttribute("data-val", v); }} id="wl-species" />
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" placeholder="Count" id="wl-count"
                    className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
                  <input type="date" id="wl-date"
                    className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 focus:border-neutral-600 focus:outline-none" />
                </div>
                <button type="button" onClick={() => {
                  const species = (document.getElementById("wl-species") as HTMLInputElement)?.getAttribute("data-val") || (document.getElementById("wl-species") as HTMLInputElement)?.value;
                  const count = (document.getElementById("wl-count") as HTMLInputElement)?.value;
                  const date = (document.getElementById("wl-date") as HTMLInputElement)?.value;
                  if (!species) return;
                  setWildlifeItems([...wildlifeItems, { id: crypto.randomUUID(), species, count: count ? parseInt(count) : undefined, date: date || undefined }]);
                  (document.getElementById("wl-species") as HTMLInputElement)!.value = "";
                  (document.getElementById("wl-count") as HTMLInputElement)!.value = "";
                  (document.getElementById("wl-date") as HTMLInputElement)!.value = "";
                }}
                  className="w-full border border-neutral-700 bg-neutral-800 py-1.5 text-[10px] tracking-wider text-neutral-400 hover:bg-neutral-700 transition-all">
                  ADD
                </button>
              </div>
            )}
          </ExtraSection>

          <ExtraSection title="WEATHER" items={weatherItems} open={showWeather} onToggle={() => setShowWeather(!showWeather)}>
            {showWeather && (
              <div className="mb-3 border border-neutral-800 p-3 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <input type="date" id="we-date"
                    className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 focus:border-neutral-600 focus:outline-none" />
                  <input type="text" placeholder="Condition" id="we-condition"
                    className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" step="any" placeholder="High °C" id="we-high"
                    className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
                  <input type="number" step="any" placeholder="Low °C" id="we-low"
                    className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
                </div>
                <button type="button" id="we-autofill"
                  className="w-full border border-neutral-800 bg-transparent py-1 text-[10px] tracking-wider text-neutral-600 hover:text-neutral-400 transition-all"
                  onClick={async () => {
                    const d = (document.getElementById("we-date") as HTMLInputElement)?.value;
                    if (!d || !lat || !lng) return;
                    const btn = document.getElementById("we-autofill") as HTMLButtonElement;
                    btn.textContent = "FETCHING...";
                    try {
                      const res = await api.get(`/v1/weather/fetch?lat=${lat}&lng=${lng}&date=${d}`, token);
                      if (res.ok) {
                        const data = await res.json();
                        if (data.condition) (document.getElementById("we-condition") as HTMLInputElement)!.value = data.condition;
                        if (data.temp_high != null) (document.getElementById("we-high") as HTMLInputElement)!.value = data.temp_high;
                        if (data.temp_low != null) (document.getElementById("we-low") as HTMLInputElement)!.value = data.temp_low;
                      }
                    } catch {}
                    btn.textContent = "AUTO-FILL WEATHER";
                  }}>
                  AUTO-FILL WEATHER
                </button>
                <button type="button" onClick={() => {
                  const date = (document.getElementById("we-date") as HTMLInputElement)?.value;
                  const condition = (document.getElementById("we-condition") as HTMLInputElement)?.value;
                  const high = (document.getElementById("we-high") as HTMLInputElement)?.value;
                  const low = (document.getElementById("we-low") as HTMLInputElement)?.value;
                  if (!date) return;
                  setWeatherItems([...weatherItems, { id: crypto.randomUUID(), date, condition: condition || undefined, temp_high: high ? parseFloat(high) : undefined, temp_low: low ? parseFloat(low) : undefined }]);
                  (document.getElementById("we-date") as HTMLInputElement)!.value = "";
                  (document.getElementById("we-condition") as HTMLInputElement)!.value = "";
                  (document.getElementById("we-high") as HTMLInputElement)!.value = "";
                  (document.getElementById("we-low") as HTMLInputElement)!.value = "";
                }}
                  className="w-full border border-neutral-700 bg-neutral-800 py-1.5 text-[10px] tracking-wider text-neutral-400 hover:bg-neutral-700 transition-all">
                  ADD
                </button>
              </div>
            )}
          </ExtraSection>

          <ExtraSection title="COSTS" items={costItems} open={showCosts} onToggle={() => setShowCosts(!showCosts)}>
            {showCosts && (
              <div className="mb-3 border border-neutral-800 p-3 space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" step="0.01" placeholder="Amount" id="co-amount"
                    className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
                  <select id="co-category"
                    className="border-b border-neutral-800 bg-neutral-950 pb-1 text-xs text-neutral-300 focus:border-neutral-600 focus:outline-none">
                    <option value="">Category</option>
                    <option value="food">Food</option><option value="transport">Transport</option><option value="accommodation">Accommodation</option><option value="activity">Activity</option><option value="shopping">Shopping</option><option value="other">Other</option>
                  </select>
                </div>
                <input type="text" placeholder="Description" id="co-desc"
                  className="w-full border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
                <button type="button" onClick={() => {
                  const amount = (document.getElementById("co-amount") as HTMLInputElement)?.value;
                  const category = (document.getElementById("co-category") as HTMLSelectElement)?.value;
                  const description = (document.getElementById("co-desc") as HTMLInputElement)?.value;
                  if (!amount) return;
                  setCostItems([...costItems, { id: crypto.randomUUID(), amount: parseFloat(amount), category: category || undefined, description: description || undefined }]);
                  (document.getElementById("co-amount") as HTMLInputElement)!.value = "";
                  (document.getElementById("co-category") as HTMLSelectElement)!.value = "";
                  (document.getElementById("co-desc") as HTMLInputElement)!.value = "";
                }}
                  className="w-full border border-neutral-700 bg-neutral-800 py-1.5 text-[10px] tracking-wider text-neutral-400 hover:bg-neutral-700 transition-all">
                  ADD
                </button>
              </div>
            )}
          </ExtraSection>

          <button type="submit" disabled={createPlace.isPending}
            className="w-full border border-neutral-700 bg-neutral-800 py-3 text-xs tracking-[0.2em] text-neutral-400 hover:bg-neutral-700 hover:text-white transition-all disabled:opacity-50">
            {createPlace.isPending ? "SAVING..." : "SAVE PLACE"}
          </button>
        </form>
      )}

      <div className="mb-6">
        <input
          type="text"
          placeholder="Search places..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-400 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none"
        />
      </div>

      <div className="space-y-2">
        {places?.length === 0 && (
          <p className="text-center text-xs text-neutral-700 py-12">No places yet</p>
        )}
        {places?.map((place) => (
          <Link
            key={place.id}
            to="/places/$placeId"
            params={{ placeId: place.id }}
            className="group flex items-center justify-between border-b border-neutral-900 py-3 hover:border-neutral-700 transition-colors"
          >
            <div>
              <p className="text-sm text-neutral-300 group-hover:text-neutral-100 transition-colors">{place.name}</p>
              <p className="text-[10px] text-neutral-700 mt-0.5">
                {[place.country, place.region].filter(Boolean).join(" · ") || "—"}
              </p>
            </div>
            <p className="text-[10px] text-neutral-700">
              {place.lat.toFixed(2)}, {place.lng.toFixed(2)}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
