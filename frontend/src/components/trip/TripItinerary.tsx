import { useMemo, useState, type DragEvent, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { ItineraryItem, PlaceSummary } from "@/lib/types";

const ITEM_TYPES = ["place", "food", "activity", "transport", "booking", "note", "other"] as const;

const TYPE_STYLES: Record<string, string> = {
  place: "text-emerald-600",
  food: "text-amber-600",
  activity: "text-sky-600",
  transport: "text-violet-500",
  booking: "text-rose-600",
  note: "text-neutral-500",
  other: "text-neutral-500",
};

function formatISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function isoDays(start?: string | null, end?: string | null): string[] {
  if (!start || !end) return [];
  const s = new Date(`${start}T00:00:00`);
  const e = new Date(`${end}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return [];
  const days: string[] = [];
  const cur = new Date(s);
  let guard = 0;
  while (cur <= e && guard < 120) {
    days.push(formatISODate(cur));
    cur.setDate(cur.getDate() + 1);
    guard += 1;
  }
  return days;
}

function dayLabel(day: string): string {
  const d = new Date(`${day}T00:00:00`);
  return d.toLocaleDateString("de-CH", { weekday: "short", day: "numeric", month: "short" });
}

function order(a: ItineraryItem, b: ItineraryItem): number {
  return a.position - b.position || (a.start_time ?? "").localeCompare(b.start_time ?? "");
}

interface Props {
  tripId: string;
  startDate: string | null;
  endDate: string | null;
  places: PlaceSummary[];
  token: string | null;
}

export function TripItinerary({ tripId, startDate, endDate, places, token }: Props) {
  const queryClient = useQueryClient();
  const [addingDay, setAddingDay] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverDay, setDragOverDay] = useState<string | null>(null);

  const queryKey = ["itinerary", tripId];
  const { data } = useQuery<ItineraryItem[]>({
    queryKey,
    queryFn: () => api.getJson(`/v1/itinerary?trip_id=${tripId}`, token),
    enabled: !!token,
  });

  const items = useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const days = useMemo(() => isoDays(startDate, endDate), [startDate, endDate]);

  const grouped = useMemo(() => {
    const map = new Map<string, ItineraryItem[]>();
    for (const d of days) map.set(d, []);
    for (const item of items) {
      const key = item.day ?? "";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(item);
    }
    for (const list of map.values()) list.sort(order);
    return map;
  }, [items, days]);

  const orderedKeys = useMemo(() => {
    const extras = [...grouped.keys()].filter((k) => k !== "" && !days.includes(k)).sort();
    const hasUnscheduled = (grouped.get("")?.length ?? 0) > 0;
    return [...days, ...extras, ...(hasUnscheduled || days.length === 0 ? [""] : [])];
  }, [days, grouped]);

  const invalidate = () => queryClient.invalidateQueries({ queryKey });

  const createItem = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.postJson("/v1/itinerary", body, token),
    onSuccess: () => {
      invalidate();
      setAddingDay(null);
    },
  });

  const deleteItem = useMutation({
    mutationFn: (id: string) => api.delete(`/v1/itinerary/${id}`, token),
    onSuccess: invalidate,
  });

  const reorder = useMutation({
    mutationFn: (payload: { id: string; day: string | null; position: number }[]) =>
      api.postJson("/v1/itinerary/reorder", { items: payload }, token),
    onSettled: invalidate,
  });

  const autoSort = useMutation({
    mutationFn: (day: string) =>
      api.postJson("/v1/itinerary/auto-sort", { trip_id: tripId, day: day || null }, token),
    onSettled: invalidate,
  });

  function move(itemId: string, toDay: string, beforeId?: string | null) {
    const source = items.find((i) => i.id === itemId);
    if (!source) return;
    const others = items.filter((i) => i.id !== itemId).map((i) => ({ ...i }));
    const moved = { ...source, day: toDay || null };
    const target = others.filter((i) => (i.day ?? "") === toDay).sort(order);
    let index = target.length;
    if (beforeId) {
      const at = target.findIndex((i) => i.id === beforeId);
      if (at >= 0) index = at;
    }
    target.splice(index, 0, moved);
    target.forEach((i, idx) => { i.position = idx; });
    const rest = others.filter((i) => (i.day ?? "") !== toDay);
    const next = [...rest, ...target];
    queryClient.setQueryData(queryKey, next);
    reorder.mutate(next.map((i) => ({ id: i.id, day: i.day, position: i.position })));
  }

  function handleDrop(e: DragEvent, day: string) {
    e.preventDefault();
    if (draggingId) move(draggingId, day);
    setDraggingId(null);
    setDragOverDay(null);
  }

  function handleDropOnItem(e: DragEvent, day: string, beforeId: string) {
    e.preventDefault();
    e.stopPropagation();
    if (draggingId && draggingId !== beforeId) move(draggingId, day, beforeId);
    setDraggingId(null);
    setDragOverDay(null);
  }

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xs tracking-[0.2em] text-neutral-600">ITINERARY</h2>
        <p className="text-[10px] tracking-wider text-neutral-700">{items.length} ITEMS</p>
      </div>

      {days.length === 0 && (
        <p className="mb-4 text-[10px] text-neutral-700">
          Set trip start and end dates to plan day by day. Items without a date land in Unscheduled.
        </p>
      )}

      <div className="space-y-5">
        {orderedKeys.map((key) => {
          const list = grouped.get(key) ?? [];
          const label = key === "" ? "UNSCHEDULED" : dayLabel(key);
          const isOver = dragOverDay === key;
          return (
            <div
              key={key || "unscheduled"}
              onDragOver={(e) => { e.preventDefault(); setDragOverDay(key); }}
              onDragLeave={() => setDragOverDay((d) => (d === key ? null : d))}
              onDrop={(e) => handleDrop(e, key)}
              className={`border border-neutral-800 ${isOver ? "border-neutral-600 bg-neutral-900/40" : ""} transition-colors`}
            >
              <div className="flex items-center justify-between border-b border-neutral-900 px-4 py-2">
                <p className="text-[10px] tracking-[0.2em] text-neutral-500 uppercase">{label}</p>
                <div className="flex items-center gap-3">
                  {list.length > 1 && (
                    <button
                      onClick={() => autoSort.mutate(key)}
                      disabled={autoSort.isPending}
                      title="Sort this day by shortest route"
                      className="text-[10px] tracking-wider text-neutral-700 hover:text-neutral-400 disabled:opacity-40 transition-colors"
                    >
                      SORT
                    </button>
                  )}
                  <button
                    onClick={() => setAddingDay(addingDay === key ? null : key)}
                    className="text-[10px] tracking-wider text-neutral-700 hover:text-neutral-400 transition-colors"
                  >
                    {addingDay === key ? "CANCEL" : "+ ADD"}
                  </button>
                </div>
              </div>

              {addingDay === key && (
                <AddItemForm
                  day={key || null}
                  places={places}
                  pending={createItem.isPending}
                  onCancel={() => setAddingDay(null)}
                  onSubmit={(body) =>
                    createItem.mutate({ ...body, trip_id: tripId, day: key || null })
                  }
                />
              )}

              {list.length === 0 ? (
                <p className="px-4 py-3 text-[10px] text-neutral-800">Drag items here or add one.</p>
              ) : (
                <div className="divide-y divide-neutral-900">
                  {list.map((item) => (
                    <div
                      key={item.id}
                      draggable
                      onDragStart={() => setDraggingId(item.id)}
                      onDragEnd={() => { setDraggingId(null); setDragOverDay(null); }}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => handleDropOnItem(e, key, item.id)}
                      className={`group flex items-start gap-3 px-4 py-2.5 ${draggingId === item.id ? "opacity-40" : ""}`}
                    >
                      <span className="mt-1 cursor-grab text-[10px] text-neutral-800 group-hover:text-neutral-600">⠿</span>
                      <div className="w-12 shrink-0 text-[10px] font-mono text-neutral-600">
                        {item.start_time ? item.start_time.slice(0, 5) : "—"}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm text-neutral-300">{item.title}</p>
                          <span className={`text-[9px] uppercase tracking-wider ${TYPE_STYLES[item.item_type] ?? "text-neutral-600"}`}>
                            {item.item_type}
                          </span>
                        </div>
                        {item.notes && <p className="mt-0.5 text-[10px] text-neutral-600">{item.notes}</p>}
                        {item.place_id && (
                          <a href={`/places/${item.place_id}`} className="text-[10px] text-neutral-700 hover:text-neutral-500">
                            open place →
                          </a>
                        )}
                      </div>
                      <button
                        onClick={() => deleteItem.mutate(item.id)}
                        className="text-[10px] text-neutral-800 opacity-0 transition-opacity hover:text-red-700 group-hover:opacity-100"
                      >
                        remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

interface AddItemFormProps {
  day: string | null;
  places: PlaceSummary[];
  pending: boolean;
  onCancel: () => void;
  onSubmit: (body: Record<string, unknown>) => void;
}

function AddItemForm({ day, places, pending, onCancel, onSubmit }: AddItemFormProps) {
  const [title, setTitle] = useState("");
  const [itemType, setItemType] = useState<string>("place");
  const [startTime, setStartTime] = useState("");
  const [placeId, setPlaceId] = useState("");
  const [notes, setNotes] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    const place = places.find((p) => p.id === placeId);
    onSubmit({
      title: title.trim(),
      item_type: itemType,
      start_time: startTime || null,
      place_id: placeId || null,
      lat: place?.lat ?? null,
      lng: place?.lng ?? null,
      notes: notes.trim() || null,
    });
  }

  return (
    <form onSubmit={submit} className="space-y-2 border-b border-neutral-900 bg-neutral-950 px-4 py-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_auto]">
        <input
          autoFocus
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder={day ? `Add to ${dayLabel(day)}` : "Add an idea"}
          className="w-full border-b border-neutral-800 bg-transparent pb-1 text-sm text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none"
          required
        />
        <input
          type="time"
          value={startTime}
          onChange={(e) => setStartTime(e.target.value)}
          className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-400 focus:border-neutral-600 focus:outline-none"
        />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <select
          value={itemType}
          onChange={(e) => setItemType(e.target.value)}
          className="border border-neutral-800 bg-neutral-950 px-2 py-1 text-xs text-neutral-400 focus:border-neutral-600 focus:outline-none"
        >
          {ITEM_TYPES.map((t) => (
            <option key={t} value={t}>{t}</option>
          ))}
        </select>
        <select
          value={placeId}
          onChange={(e) => setPlaceId(e.target.value)}
          className="border border-neutral-800 bg-neutral-950 px-2 py-1 text-xs text-neutral-400 focus:border-neutral-600 focus:outline-none"
        >
          <option value="">no place link</option>
          {places.map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
      </div>
      <input
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Notes (optional)"
        className="w-full border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-400 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none"
      />
      <div className="flex gap-2 pt-1">
        <button
          type="submit"
          disabled={pending}
          className="border border-neutral-700 bg-neutral-800 px-4 py-1.5 text-[10px] tracking-[0.2em] text-neutral-400 hover:bg-neutral-700 hover:text-white transition-all disabled:opacity-50"
        >
          {pending ? "SAVING..." : "ADD"}
        </button>
        <button type="button" onClick={onCancel} className="text-[10px] tracking-wider text-neutral-700 hover:text-neutral-500">
          CANCEL
        </button>
      </div>
    </form>
  );
}
