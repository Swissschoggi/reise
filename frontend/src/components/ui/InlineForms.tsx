import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";

export function CollapsibleSection({ title, count, children, onAdd, adding }: {
  title: string; count?: number; children: React.ReactNode; onAdd?: () => void; adding?: boolean;
}) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[10px] tracking-[0.2em] text-neutral-600">{title}{count !== undefined ? ` (${count})` : ""}</p>
        {onAdd && (
          <button onClick={onAdd} className="text-[10px] tracking-wider text-neutral-700 hover:text-neutral-500 transition-colors">
            {adding ? "\u2212" : "+"}
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

export function AddWildlifeForm({ placeId, token, onDone }: { placeId: string; token: string; onDone: () => void }) {
  const qc = useQueryClient();
  const [species, setSpecies] = useState("");
  const [count, setCount] = useState("");
  const [date, setDate] = useState("");
  const [habitat, setHabitat] = useState("");

  const create = useMutation({
    mutationFn: (b: Record<string, unknown>) => api.post("/v1/wildlife", b, token),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["wildlife", placeId] }); qc.invalidateQueries({ queryKey: ["timeline"] }); onDone(); },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!species) return;
    create.mutate({ species, count: count ? parseInt(count) : undefined, date: date || undefined, habitat: habitat || undefined, place_id: placeId });
    setSpecies(""); setCount(""); setDate(""); setHabitat("");
  }

  return (
    <form onSubmit={handleSubmit} className="mb-3 border border-neutral-800 p-3 space-y-2">
      <input type="text" placeholder="Species" value={species} onChange={(e) => setSpecies(e.target.value)}
        className="w-full border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" required />
      <div className="grid grid-cols-2 gap-2">
        <input type="number" placeholder="Count" value={count} onChange={(e) => setCount(e.target.value)}
          className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
          className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 focus:border-neutral-600 focus:outline-none" />
      </div>
      <input type="text" placeholder="Habitat (e.g. forest, alpine)" value={habitat} onChange={(e) => setHabitat(e.target.value)}
        className="w-full border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
      <button type="submit" disabled={create.isPending}
        className="w-full border border-neutral-700 bg-neutral-800 py-1.5 text-[10px] tracking-wider text-neutral-400 hover:bg-neutral-700 transition-all disabled:opacity-50">
        {create.isPending ? "SAVING..." : "ADD"}
      </button>
    </form>
  );
}

export function AddWeatherForm({ placeId, token, onDone }: { placeId: string; token: string; onDone: () => void }) {
  const qc = useQueryClient();
  const [date, setDate] = useState("");
  const [tempHigh, setTempHigh] = useState("");
  const [tempLow, setTempLow] = useState("");
  const [condition, setCondition] = useState("");
  const [humidity, setHumidity] = useState("");
  const [windSpeed, setWindSpeed] = useState("");
  const [fetching, setFetching] = useState(false);

  const create = useMutation({
    mutationFn: (b: Record<string, unknown>) => api.post("/v1/weather", b, token),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["weather", placeId] }); qc.invalidateQueries({ queryKey: ["timeline"] }); onDone(); },
  });

  async function autoFill() {
    if (!date) return;
    setFetching(true);
    try {
      const placeRes = await api.get(`/v1/places/${placeId}`, token);
      if (!placeRes.ok) return;
      const place = await placeRes.json();
      const res = await api.get(`/v1/weather/fetch?lat=${place.lat}&lng=${place.lng}&date=${date}`, token);
      if (res.ok) {
        const data = await res.json();
        if (data.temp_high != null) setTempHigh(data.temp_high.toString());
        if (data.temp_low != null) setTempLow(data.temp_low.toString());
        if (data.condition) setCondition(data.condition);
        if (data.humidity != null) setHumidity(data.humidity.toString());
        if (data.wind_speed != null) setWindSpeed(data.wind_speed.toString());
      }
    } catch {}
    setFetching(false);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!date) return;
    create.mutate({
      date,
      temp_high: tempHigh ? parseFloat(tempHigh) : undefined,
      temp_low: tempLow ? parseFloat(tempLow) : undefined,
      condition: condition || undefined,
      humidity: humidity ? parseInt(humidity) : undefined,
      wind_speed: windSpeed ? parseFloat(windSpeed) : undefined,
      place_id: placeId,
    });
    setDate(""); setTempHigh(""); setTempLow(""); setCondition(""); setHumidity(""); setWindSpeed("");
  }

  return (
    <form onSubmit={handleSubmit} className="mb-3 border border-neutral-800 p-3 space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
          className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 focus:border-neutral-600 focus:outline-none" required />
        <input type="text" placeholder="Condition" value={condition} onChange={(e) => setCondition(e.target.value)}
          className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <input type="number" step="any" placeholder="High °C" value={tempHigh} onChange={(e) => setTempHigh(e.target.value)}
          className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
        <input type="number" step="any" placeholder="Low °C" value={tempLow} onChange={(e) => setTempLow(e.target.value)}
          className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <input type="number" placeholder="Humidity %" value={humidity} onChange={(e) => setHumidity(e.target.value)}
          className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
        <input type="number" step="any" placeholder="Wind km/h" value={windSpeed} onChange={(e) => setWindSpeed(e.target.value)}
          className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
      </div>
      {date && (
        <button type="button" onClick={autoFill} disabled={fetching}
          className="w-full border border-neutral-800 bg-transparent py-1 text-[10px] tracking-wider text-neutral-600 hover:text-neutral-400 transition-all disabled:opacity-50">
          {fetching ? "FETCHING..." : "AUTO-FILL WEATHER"}
        </button>
      )}
      <button type="submit" disabled={create.isPending}
        className="w-full border border-neutral-700 bg-neutral-800 py-1.5 text-[10px] tracking-wider text-neutral-400 hover:bg-neutral-700 transition-all disabled:opacity-50">
        {create.isPending ? "SAVING..." : "ADD"}
      </button>
    </form>
  );
}

export function AddExpenseForm({ placeId, token, onDone }: { placeId: string; token: string; onDone: () => void }) {
  const qc = useQueryClient();
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [date, setDate] = useState("");
  const [paidBy, setPaidBy] = useState("");

  const create = useMutation({
    mutationFn: (b: Record<string, unknown>) => api.post("/v1/expenses", b, token),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["expenses", placeId] }); qc.invalidateQueries({ queryKey: ["timeline"] }); onDone(); },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!amount) return;
    create.mutate({
      amount: parseFloat(amount),
      description: description || undefined,
      category: category || undefined,
      date: date || undefined,
      paid_by: paidBy || undefined,
      place_id: placeId,
    });
    setAmount(""); setDescription(""); setCategory(""); setDate(""); setPaidBy("");
  }

  return (
    <form onSubmit={handleSubmit} className="mb-3 border border-neutral-800 p-3 space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <input type="number" step="0.01" placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)}
          className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" required />
        <select value={category} onChange={(e) => setCategory(e.target.value)}
          className="border-b border-neutral-800 bg-neutral-950 pb-1 text-xs text-neutral-300 focus:border-neutral-600 focus:outline-none">
          <option value="">Category</option>
          <option value="food">Food</option>
          <option value="transport">Transport</option>
          <option value="accommodation">Accommodation</option>
          <option value="activity">Activity</option>
          <option value="shopping">Shopping</option>
          <option value="other">Other</option>
        </select>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
          className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 focus:border-neutral-600 focus:outline-none" />
        <input type="text" placeholder="Paid by" value={paidBy} onChange={(e) => setPaidBy(e.target.value)}
          className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
      </div>
      <input type="text" placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)}
        className="w-full border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
      <button type="submit" disabled={create.isPending}
        className="w-full border border-neutral-700 bg-neutral-800 py-1.5 text-[10px] tracking-wider text-neutral-400 hover:bg-neutral-700 transition-all disabled:opacity-50">
        {create.isPending ? "SAVING..." : "ADD"}
      </button>
    </form>
  );
}

export function Empty() {
  return <p className="text-xs text-neutral-800 py-2 italic">Nothing yet</p>;
}

export function EntryCard({ children }: { children: React.ReactNode }) {
  return <div className="border-l-2 border-neutral-800 pl-4 py-1 mb-2">{children}</div>;
}
