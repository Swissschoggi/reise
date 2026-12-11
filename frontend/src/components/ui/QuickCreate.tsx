import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { PlaceSummary } from "@/lib/types";
import { AddressAutocomplete } from "@/components/ui/AddressAutocomplete";

type CreateType = "journal_entry" | "activity" | "expense" | "place" | "photo" | null;

export function QuickCreate({ onClose }: { onClose: () => void }) {
  const { token } = useAuth();
  const [type, setType] = useState<CreateType>(null);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-t-xl border border-neutral-800 bg-neutral-950 p-6 pb-10"
        onClick={(e) => e.stopPropagation()}
      >
        {type === null ? (
          <>
            <div className="mb-6 flex items-center justify-between">
              <span className="text-xs tracking-[0.2em] text-neutral-600">QUICK LOG</span>
              <button onClick={onClose} className="text-xs text-neutral-700 hover:text-neutral-500">&times;</button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <TypeButton label="Journal" onClick={() => setType("journal_entry")} />
              <TypeButton label="Activity" onClick={() => setType("activity")} />
              <TypeButton label="Expense" onClick={() => setType("expense")} />
              <TypeButton label="Place" onClick={() => setType("place")} />
              <TypeButton label="Photo" onClick={() => setType("photo")} />
            </div>
          </>
        ) : (
          <>
            <button onClick={() => setType(null)} className="mb-4 text-xs text-neutral-700 hover:text-neutral-500">&larr; BACK</button>
            <CreateForm type={type} onSuccess={onClose} token={token} />
          </>
        )}
      </div>
    </div>
  );
}

function TypeButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="rounded-lg border border-neutral-800 bg-neutral-900 py-4 text-sm text-neutral-400 hover:border-neutral-700 hover:text-neutral-200 transition-all"
    >
      {label}
    </button>
  );
}

function CreateForm({ type, onSuccess, token }: { type: NonNullable<CreateType>; onSuccess: () => void; token: string | null }) {
  switch (type) {
    case "journal_entry": return <JournalForm onSuccess={onSuccess} token={token} />;
    case "activity": return <ActivityForm onSuccess={onSuccess} token={token} />;
    case "expense": return <ExpenseForm onSuccess={onSuccess} token={token} />;
    case "place": return <PlaceForm onSuccess={onSuccess} token={token} />;
    case "photo": return <PhotoForm onSuccess={onSuccess} token={token} />;
  }
}

function PlaceForm({ onSuccess, token }: { onSuccess: () => void; token: string | null }) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [country, setCountry] = useState("");

  const create = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.post("/v1/places", body, token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["places"] });
      queryClient.invalidateQueries({ queryKey: ["timeline"] });
      onSuccess();
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name || !lat || !lng) return;
    create.mutate({ name, lat: parseFloat(lat), lng: parseFloat(lng), country: country || undefined });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <Field label="ADDRESS">
        <AddressAutocomplete
          onSelect={(s) => {
            setLat(String(s.lat));
            setLng(String(s.lng));
            setCountry(s.country ?? "");
            if (!name) setName(s.display_name.split(",")[0] ?? "");
          }}
          placeholder="Search for a place..."
        />
      </Field>
      <Field label="NAME"><input value={name} onChange={(e) => setName(e.target.value)} className="w-full border-b border-neutral-800 bg-transparent pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" required /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="LAT"><input type="number" step="any" value={lat} onChange={(e) => setLat(e.target.value)} className="w-full border-b border-neutral-800 bg-transparent pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" required /></Field>
        <Field label="LNG"><input type="number" step="any" value={lng} onChange={(e) => setLng(e.target.value)} className="w-full border-b border-neutral-800 bg-transparent pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" required /></Field>
      </div>
      <Field label="COUNTRY"><input value={country} onChange={(e) => setCountry(e.target.value)} className="w-full border-b border-neutral-800 bg-transparent pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" /></Field>
      <SubmitButton text={create.isPending ? "SAVING..." : "SAVE PLACE"} disabled={create.isPending} />
    </form>
  );
}

function JournalForm({ onSuccess, token }: { onSuccess: () => void; token: string | null }) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [date, setDate] = useState("");
  const [placeId, setPlaceId] = useState("");

  const { data: places } = useQuery<PlaceSummary[]>({ queryKey: ["places"], queryFn: () => api.get("/v1/places", token).then((r) => r.json()), enabled: !!token });

  const create = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.post("/v1/journal", body, token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["journal"] });
      queryClient.invalidateQueries({ queryKey: ["timeline"] });
      onSuccess();
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title || !content || !placeId) return;
    create.mutate({ title, content, date: date || undefined, place_id: placeId });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <Field label="TITLE"><input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full border-b border-neutral-800 bg-transparent pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" required /></Field>
      <Field label="ENTRY"><textarea value={content} onChange={(e) => setContent(e.target.value)} rows={3} className="w-full border border-neutral-800 bg-transparent px-2 py-1.5 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none resize-none" required /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="DATE"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full border-b border-neutral-800 bg-transparent pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" /></Field>
        <Field label="PLACE">
          <select value={placeId} onChange={(e) => setPlaceId(e.target.value)} className="w-full border-b border-neutral-800 bg-neutral-950 pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" required>
            <option value="">Select</option>
            {places?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
      </div>
      <SubmitButton text={create.isPending ? "SAVING..." : "SAVE ENTRY"} disabled={create.isPending} />
    </form>
  );
}

function ActivityForm({ onSuccess, token }: { onSuccess: () => void; token: string | null }) {
  const queryClient = useQueryClient();
  const [type, setType] = useState("hike");
  const [name, setName] = useState("");
  const [date, setDate] = useState("");
  const [placeId, setPlaceId] = useState("");
  const [distance, setDistance] = useState("");
  const [duration, setDuration] = useState("");
  const [elevation, setElevation] = useState("");
  const [flightNo, setFlightNo] = useState("");
  const [lookingUp, setLookingUp] = useState(false);

  const { data: places } = useQuery<PlaceSummary[]>({ queryKey: ["places"], queryFn: () => api.get("/v1/places", token).then((r) => r.json()), enabled: !!token });

  const create = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.post("/v1/activities", body, token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["activities"] });
      queryClient.invalidateQueries({ queryKey: ["timeline"] });
      onSuccess();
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
        if (data.departure_iata && data.arrival_iata) {
          if (!distance) setDistance("");
          if (!duration) setDuration("");
        }
      }
    } catch {}
    setLookingUp(false);
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!name || !placeId) return;
    create.mutate({
      activity_type: type, name, date: date || undefined, place_id: placeId,
      distance_km: distance ? parseFloat(distance) : undefined,
      duration_minutes: duration ? parseFloat(duration) : undefined,
      elevation_gain: elevation ? parseFloat(elevation) : undefined,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <Field label="TYPE">
        <select value={type} onChange={(e) => setType(e.target.value)} className="w-full border-b border-neutral-800 bg-neutral-950 pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none">
          {["hike", "dive", "camping", "flight", "climb", "bike", "run", "other"].map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
      </Field>
      {type === "flight" && (
        <div className="flex gap-2">
          <input type="text" placeholder="Flight number (e.g. LX138)" value={flightNo} onChange={(e) => setFlightNo(e.target.value.toUpperCase())}
            className="flex-1 border-b border-neutral-800 bg-transparent pb-1 text-sm text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
          <button type="button" onClick={lookupFlight} disabled={lookingUp || !flightNo}
            className="shrink-0 text-[9px] tracking-wider text-neutral-600 hover:text-neutral-400 transition-all disabled:opacity-50">
            {lookingUp ? "..." : "LOOKUP"}
          </button>
        </div>
      )}
      <Field label="NAME"><input value={name} onChange={(e) => setName(e.target.value)} className="w-full border-b border-neutral-800 bg-transparent pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" required /></Field>
      <div className="grid grid-cols-2 gap-3">
        {["hike", "flight"].includes(type) && (
          <Field label="DISTANCE (km)"><input type="number" step="any" value={distance} onChange={(e) => setDistance(e.target.value)} className="w-full border-b border-neutral-800 bg-transparent pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" /></Field>
        )}
        {["hike", "dive", "flight"].includes(type) && (
          <Field label="DURATION (min)"><input type="number" step="any" value={duration} onChange={(e) => setDuration(e.target.value)} className="w-full border-b border-neutral-800 bg-transparent pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" /></Field>
        )}
        {type === "hike" && (
          <Field label="ELEVATION (m)"><input type="number" step="any" value={elevation} onChange={(e) => setElevation(e.target.value)} className="w-full border-b border-neutral-800 bg-transparent pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" /></Field>
        )}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="DATE"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-full border-b border-neutral-800 bg-transparent pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" /></Field>
        <Field label="PLACE">
          <select value={placeId} onChange={(e) => setPlaceId(e.target.value)} className="w-full border-b border-neutral-800 bg-neutral-950 pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" required>
            <option value="">Select</option>
            {places?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </Field>
      </div>
      <SubmitButton text={create.isPending ? "SAVING..." : "SAVE ACTIVITY"} disabled={create.isPending} />
    </form>
  );
}

function ExpenseForm({ onSuccess, token }: { onSuccess: () => void; token: string | null }) {
  const queryClient = useQueryClient();
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("CHF");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [placeId, setPlaceId] = useState("");

  const { data: places } = useQuery<PlaceSummary[]>({ queryKey: ["places"], queryFn: () => api.get("/v1/places", token).then((r) => r.json()), enabled: !!token });

  const create = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.post("/v1/expenses", body, token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      queryClient.invalidateQueries({ queryKey: ["timeline"] });
      onSuccess();
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!amount || !placeId) return;
    create.mutate({ amount: parseFloat(amount), currency, description: description || undefined, category: category || undefined, place_id: placeId });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <Field label="AMOUNT"><input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full border-b border-neutral-800 bg-transparent pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" required /></Field>
        <Field label="CURRENCY">
          <select value={currency} onChange={(e) => setCurrency(e.target.value)} className="w-full border-b border-neutral-800 bg-neutral-950 pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none">
            <option value="CHF">CHF</option>
            <option value="EUR">EUR</option>
            <option value="USD">USD</option>
            <option value="GBP">GBP</option>
          </select>
        </Field>
      </div>
      <Field label="DESCRIPTION"><input value={description} onChange={(e) => setDescription(e.target.value)} className="w-full border-b border-neutral-800 bg-transparent pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" /></Field>
      <Field label="CATEGORY">
        <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full border-b border-neutral-800 bg-neutral-950 pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none">
          <option value="">Select</option>
          {["food", "transport", "accommodation", "activity", "shopping", "other"].map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </Field>
      <Field label="PLACE">
        <select value={placeId} onChange={(e) => setPlaceId(e.target.value)} className="w-full border-b border-neutral-800 bg-neutral-950 pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" required>
          <option value="">Select</option>
          {places?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </Field>
      <SubmitButton text={create.isPending ? "SAVING..." : "SAVE EXPENSE"} disabled={create.isPending} />
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">{label}</p>
      {children}
    </div>
  );
}

function PhotoForm({ onSuccess, token }: { onSuccess: () => void; token: string | null }) {
  const queryClient = useQueryClient();
  const [file, setFile] = useState<File | null>(null);
  const [placeId, setPlaceId] = useState("");

  const { data: places } = useQuery<PlaceSummary[]>({ queryKey: ["places"], queryFn: () => api.get("/v1/places", token).then((r) => r.json()), enabled: !!token });

  const create = useMutation({
    mutationFn: async ({ file, placeId }: { file: File; placeId: string }) => {
      const fd = new FormData();
      fd.append("file", file);
      return api.post(`/v1/media/upload?place_id=${placeId}&media_type=photo`, fd, token);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["media"] });
      onSuccess();
    },
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!file || !placeId) return;
    create.mutate({ file, placeId });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <Field label="PHOTO">
        <input type="file" accept="image/*" onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="w-full text-sm text-neutral-400 file:mr-3 file:border file:border-neutral-700 file:bg-neutral-800 file:px-3 file:py-1 file:text-xs file:text-neutral-400 file:hover:bg-neutral-700" required />
      </Field>
      <Field label="PLACE">
        <select value={placeId} onChange={(e) => setPlaceId(e.target.value)} className="w-full border-b border-neutral-800 bg-neutral-950 pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" required>
          <option value="">Select</option>
          {places?.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
      </Field>
      <SubmitButton text={create.isPending ? "UPLOADING..." : "UPLOAD PHOTO"} disabled={create.isPending || !file || !placeId} />
    </form>
  );
}

function SubmitButton({ text, disabled }: { text: string; disabled: boolean }) {
  return (
    <button type="submit" disabled={disabled}
      className="w-full border border-neutral-700 bg-neutral-800 py-2.5 text-xs tracking-[0.2em] text-neutral-400 hover:bg-neutral-700 hover:text-white transition-all disabled:opacity-50"
    >
      {text}
    </button>
  );
}
