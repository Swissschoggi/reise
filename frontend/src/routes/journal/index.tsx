import { useState, type FormEvent } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { JournalEntry, PlaceSummary, TripSummary } from "@/lib/types";


export default function JournalPage() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [date, setDate] = useState("");
  const [placeId, setPlaceId] = useState("");
  const [tripId, setTripId] = useState("");

  const { data: entries } = useQuery<JournalEntry[]>({
    queryKey: ["journal"],
    queryFn: () => api.get("/v1/journal", token).then((r) => r.json()),
    enabled: !!token,
  });

  const { data: places } = useQuery<PlaceSummary[]>({
    queryKey: ["places"],
    queryFn: () => api.get("/v1/places", token).then((r) => r.json()),
    enabled: !!token,
  });

  const { data: trips } = useQuery<TripSummary[]>({
    queryKey: ["trips"],
    queryFn: () => api.get("/v1/trips", token).then((r) => r.json()),
    enabled: !!token,
  });

  const createEntry = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.post("/v1/journal", body, token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["journal"] });
      setShowCreate(false);
      setTitle(""); setContent(""); setDate(""); setPlaceId(""); setTripId("");
    },
  });

  const deleteEntry = useMutation({
    mutationFn: (id: string) => api.delete(`/v1/journal/${id}`, token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["journal"] }),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!title || !content || !placeId) return;
    createEntry.mutate({
      title,
      content,
      date: date || undefined,
      place_id: placeId,
      trip_id: tripId || undefined,
    });
  }

  return (
    <div className="mx-auto max-w-4xl h-full overflow-y-auto p-8">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-lg font-light tracking-[0.15em] text-neutral-100">Journal</h1>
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
            <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">ENTRY</p>
            <textarea value={content} onChange={(e) => setContent(e.target.value)}
              rows={5} className="w-full border border-neutral-800 bg-transparent px-3 py-2 text-sm text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none resize-none" required />
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">DATE</p>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)}
                className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" />
            </div>
            <div>
              <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">PLACE</p>
              <select value={placeId} onChange={(e) => setPlaceId(e.target.value)}
                className="w-full border-b border-neutral-800 bg-neutral-950 px-0 pb-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" required>
                <option value="" className="text-neutral-700">Select place</option>
                {places?.map((p) => (
                  <option key={p.id} value={p.id} className="text-neutral-300">{p.name}</option>
                ))}
              </select>
            </div>
            <div>
              <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">TRIP</p>
              <select value={tripId} onChange={(e) => setTripId(e.target.value)}
                className="w-full border-b border-neutral-800 bg-neutral-950 px-0 pb-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none">
                <option value="" className="text-neutral-700">—</option>
                {trips?.map((t) => (
                  <option key={t.id} value={t.id} className="text-neutral-300">{t.title}</option>
                ))}
              </select>
            </div>
          </div>
          <button type="submit" disabled={createEntry.isPending}
            className="w-full border border-neutral-700 bg-neutral-800 py-3 text-xs tracking-[0.2em] text-neutral-400 hover:bg-neutral-700 hover:text-white transition-all disabled:opacity-50">
            {createEntry.isPending ? "SAVING..." : "SAVE ENTRY"}
          </button>
        </form>
      )}

      <div className="space-y-6">
        {entries?.length === 0 && (
          <p className="text-center text-xs text-neutral-700 py-12">No journal entries yet</p>
        )}
        {entries?.map((entry) => {
          const place = places?.find((p) => p.id === entry.place_id);
          return (
            <div key={entry.id} className="border-b border-neutral-900 pb-5 group">
              <div className="flex items-start justify-between">
                <p className="text-sm text-neutral-300">{entry.title}</p>
                <button
                  onClick={() => { if (confirm("Delete this entry?")) deleteEntry.mutate(entry.id); }}
                  className="opacity-0 group-hover:opacity-100 text-[9px] tracking-wider text-neutral-700 hover:text-red-800 transition-all"
                >
                  DELETE
                </button>
              </div>
              <p className="mt-1 text-xs text-neutral-600 leading-relaxed whitespace-pre-line">{entry.content}</p>
              <div className="mt-2 flex items-center gap-3 text-[10px] text-neutral-700">
                {place?.name && <span>{place.name}</span>}
                {entry.date && <span>{new Date(entry.date).toLocaleDateString("de-CH", { day: "numeric", month: "short", year: "numeric" })}</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
