import { useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { MapView } from "@/components/map/MapView";
import type { Tour } from "@/lib/types";

const TOUR_TYPES = ["hike", "walk", "run", "bike", "paddle", "ski", "other"];

function durationLabel(minutes: number | null): string {
  if (!minutes) return "—";
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

interface Props {
  tripId: string;
  token: string | null;
}

export function TripTours({ tripId, token }: Props) {
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [tourType, setTourType] = useState("hike");
  const [day, setDay] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const queryKey = ["tours", tripId];
  const { data } = useQuery<Tour[]>({
    queryKey,
    queryFn: () => api.getJson(`/v1/tours?trip_id=${tripId}`, token),
    enabled: !!token,
  });
  const tours = useMemo(() => (Array.isArray(data) ? data : []), [data]);
  const selected = useMemo(
    () => tours.find((t) => t.id === selectedId) ?? tours[0] ?? null,
    [tours, selectedId],
  );

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/v1/tours/${id}`, token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });

  async function upload(file: File) {
    setError("");
    setUploading(true);
    try {
      const form = new FormData();
      form.append("trip_id", tripId);
      form.append("file", file);
      form.append("tour_type", tourType);
      if (name.trim()) form.append("name", name.trim());
      if (day) form.append("day", day);
      const res = await api.post("/v1/tours", form, token);
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: "Upload failed" }));
        throw new Error(err.detail);
      }
      setName("");
      setDay("");
      await queryClient.invalidateQueries({ queryKey });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const track = useMemo(
    () => (selected?.points ?? []).map((p) => ({ lat: p[0]!, lng: p[1]! })),
    [selected],
  );

  const profile = useMemo(() => {
    if (!selected?.points) return null;
    const elevations = selected.points.map((p) => (typeof p[2] === "number" ? p[2]! : null));
    const valid = elevations.filter((e): e is number => e !== null);
    if (valid.length < 2) return null;
    const min = Math.min(...valid);
    const max = Math.max(...valid);
    const range = max - min || 1;
    const points = elevations
      .map((ele, i) => (ele === null ? null : `${(i / (elevations.length - 1)) * 100},${100 - ((ele - min) / range) * 100}`))
      .filter((p): p is string => p !== null);
    if (points.length < 2) return null;
    const line = points.map((p, i) => `${i === 0 ? "M" : "L"}${p}`).join(" ");
    return { line, area: `${line} L100,100 L0,100 Z`, min, max };
  }, [selected]);

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xs tracking-[0.2em] text-neutral-600">TOURS &amp; TRACKS</h2>
        <p className="text-[10px] tracking-wider text-neutral-700">{tours.length} GPX</p>
      </div>

      <div className="mb-4 flex flex-wrap items-end gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name (optional)"
          className="min-w-32 flex-1 border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none"
        />
        <select
          value={tourType}
          onChange={(e) => setTourType(e.target.value)}
          className="border border-neutral-800 bg-neutral-950 px-1.5 py-0.5 text-[10px] text-neutral-400 focus:border-neutral-600 focus:outline-none"
        >
          {TOUR_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <input
          type="date"
          value={day}
          onChange={(e) => setDay(e.target.value)}
          className="border-b border-neutral-800 bg-transparent pb-1 text-[10px] text-neutral-400 focus:border-neutral-600 focus:outline-none"
        />
        <button
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="border border-neutral-800 px-3 py-1 text-[10px] tracking-wider text-neutral-500 hover:border-neutral-600 hover:text-neutral-300 disabled:opacity-50"
        >
          {uploading ? "UPLOADING..." : "+ UPLOAD GPX"}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept=".gpx,application/gpx+xml"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) upload(file);
          }}
        />
      </div>

      {error && <p className="mb-2 text-[10px] text-red-600">{error}</p>}

      {tours.length === 0 ? (
        <p className="text-xs text-neutral-800">No tours yet. Upload a GPX track.</p>
      ) : (
        <div className="space-y-4">
          <div className="divide-y divide-neutral-900">
            {tours.map((tour) => (
              <button
                key={tour.id}
                onClick={() => setSelectedId(tour.id)}
                className={`flex w-full items-center gap-3 py-2 text-left transition-colors ${
                  selected?.id === tour.id ? "text-neutral-100" : "text-neutral-400 hover:text-neutral-200"
                }`}
              >
                <span className="w-16 shrink-0 text-[9px] uppercase tracking-wider text-neutral-600">{tour.tour_type}</span>
                <span className="min-w-0 flex-1 truncate text-sm">{tour.name}</span>
                <span className="text-[10px] text-neutral-600">
                  {tour.distance_km != null ? `${tour.distance_km.toFixed(1)} km` : "—"}
                  {" · "}
                  {tour.ascent_m != null ? `+${tour.ascent_m.toFixed(0)} m` : "—"}
                  {" · "}
                  {durationLabel(tour.duration_minutes)}
                </span>
                <span
                  onClick={(e) => { e.stopPropagation(); remove.mutate(tour.id); }}
                  className="text-[10px] text-neutral-800 hover:text-red-700"
                >
                  ×
                </span>
              </button>
            ))}
          </div>

          {selected && track.length > 1 && (
            <div className="space-y-2">
              <div className="h-72 overflow-hidden rounded border border-neutral-800">
                <MapView latitude={track[0]!.lat} longitude={track[0]!.lng} zoom={12} places={[]} track={track} />
              </div>
              {profile && (
                <div className="border border-neutral-800 p-3">
                  <div className="mb-1 flex justify-between text-[9px] text-neutral-600">
                    <span>ELEVATION</span>
                    <span>{profile.min.toFixed(0)}–{profile.max.toFixed(0)} m</span>
                  </div>
                  <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-24 w-full">
                    <path d={profile.area} fill="rgba(163,163,163,0.15)" />
                    <path d={profile.line} fill="none" stroke="#a3a3a3" strokeWidth={1} vectorEffect="non-scaling-stroke" />
                  </svg>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
