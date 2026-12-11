import { useMemo, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { TripRead, PlaceSummary } from "@/lib/types";

export default function TripsPage() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [country, setCountry] = useState("");

  const { data: trips } = useQuery<TripRead[]>({
    queryKey: ["trips"],
    queryFn: () => api.getJson("/v1/trips", token),
    enabled: !!token,
  });

  const { data: places } = useQuery<PlaceSummary[]>({
    queryKey: ["places"],
    queryFn: () => api.getJson("/v1/places", token),
    enabled: !!token,
  });

  const countryOptions = useMemo(() => {
    const set = new Set<string>();
    for (const trip of trips ?? []) if (trip.country) set.add(trip.country);
    for (const place of places ?? []) if (place.country) set.add(place.country);
    return [...set].sort();
  }, [trips, places]);

  const createTrip = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.postJson("/v1/trips", body, token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["trips"] });
      setShowCreate(false);
      setTitle(""); setNotes(""); setStartDate(""); setEndDate(""); setCountry("");
    },
  });

  const deleteTrip = useMutation({
    mutationFn: (id: string) => api.delete(`/v1/trips/${id}`, token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["trips"] }),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title) return;
    createTrip.mutate({
      title,
      notes: notes || undefined,
      start_date: startDate || undefined,
      end_date: endDate || undefined,
      country: country || undefined,
    });
  }

  return (
    <div className="mx-auto max-w-4xl h-full overflow-y-auto p-8">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-lg font-light tracking-[0.15em] text-neutral-100">Trips</h1>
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
            <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">TITLE</p>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)}
              className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" required />
          </div>
          <div>
            <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">COUNTRY</p>
            <input type="text" value={country} onChange={(e) => setCountry(e.target.value)} list="trip-country-options"
              placeholder="e.g. Indonesia"
              className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
            <datalist id="trip-country-options">
              {countryOptions.map((c) => <option key={c} value={c} />)}
            </datalist>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">START</p>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)}
                className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" />
            </div>
            <div>
              <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">END</p>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)}
                className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" />
            </div>
          </div>
          <div>
            <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">NOTES</p>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)}
              rows={2} className="w-full border border-neutral-800 bg-transparent px-3 py-2 text-sm text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none resize-none" />
          </div>
          <button type="submit" disabled={createTrip.isPending}
            className="w-full border border-neutral-700 bg-neutral-800 py-3 text-xs tracking-[0.2em] text-neutral-400 hover:bg-neutral-700 hover:text-white transition-all disabled:opacity-50">
            {createTrip.isPending ? "SAVING..." : "SAVE TRIP"}
          </button>
        </form>
      )}

      <div className="space-y-3">
        {trips?.length === 0 && (
          <p className="text-center text-xs text-neutral-700 py-12">No trips yet</p>
        )}
        {trips?.map((trip) => (
          <div key={trip.id} className="group flex items-center justify-between border-b border-neutral-900 py-4 hover:border-neutral-700 transition-colors">
            <Link
              to="/trips/$tripId"
              params={{ tripId: trip.id }}
              className="flex-1"
            >
              <p className="text-sm text-neutral-300 group-hover:text-neutral-100 transition-colors">{trip.title}</p>
              <p className="text-[10px] text-neutral-700 mt-0.5">{trip.country ?? "—"}</p>
              {trip.notes && <p className="text-xs text-neutral-600 mt-1 line-clamp-1">{trip.notes}</p>}
            </Link>
            <div className="flex items-center gap-4">
              {trip.start_date && (
                <p className="text-[10px] text-neutral-700">
                  {new Date(trip.start_date).toLocaleDateString("de-CH", { day: "numeric", month: "short" })}
                  {trip.end_date && ` — ${new Date(trip.end_date).toLocaleDateString("de-CH", { day: "numeric", month: "short", year: "numeric" })}`}
                </p>
              )}
              <button
                onClick={(e) => { e.preventDefault(); if (confirm("Delete this trip?")) deleteTrip.mutate(trip.id); }}
                className="opacity-0 group-hover:opacity-100 text-[9px] tracking-wider text-neutral-700 hover:text-red-800 transition-all"
              >
                ×
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
