import { useMemo } from "react";
import { useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { MapView } from "@/components/map/MapView";
import type { PlaceSummary, PublicItineraryItem, PublicTrip } from "@/lib/types";

function fmtDate(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(`${iso}T00:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("de-CH", { weekday: "short", day: "numeric", month: "short" });
}

function dayLabel(day: string): string {
  const d = new Date(`${day}T00:00:00`);
  return d.toLocaleDateString("de-CH", { weekday: "long", day: "numeric", month: "long" });
}

export default function PublicTripPage() {
  const { token } = useParams({ from: "/share/$token" });

  const { data, isLoading, isError } = useQuery<PublicTrip>({
    queryKey: ["public-trip", token],
    queryFn: () => api.getJson(`/v1/public/trips/${token}`),
  });

  const itineraryByDay = useMemo(() => {
    const map = new Map<string, PublicItineraryItem[]>();
    for (const item of data?.itinerary ?? []) {
      const key = item.day ?? "";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(item);
    }
    return map;
  }, [data]);

  const orderedDays = useMemo(() => {
    const keys = [...itineraryByDay.keys()].filter((k) => k !== "").sort();
    if (itineraryByDay.has("")) keys.push("");
    return keys;
  }, [itineraryByDay]);

  const packingByCategory = useMemo(() => {
    const map = new Map<string, PublicTrip["packing"]>();
    for (const item of data?.packing ?? []) {
      if (!map.has(item.category)) map.set(item.category, []);
      map.get(item.category)!.push(item);
    }
    return [...map.entries()];
  }, [data]);

  const mapPlaces: PlaceSummary[] = useMemo(
    () =>
      (data?.points ?? []).map((p) => ({
        id: p.id,
        name: p.name,
        slug: "",
        lat: p.lat,
        lng: p.lng,
        country: null,
        region: null,
        color: null,
      })),
    [data],
  );

  if (isLoading) {
    return <div className="flex h-full items-center justify-center text-xs text-neutral-700">Loading...</div>;
  }

  if (isError || !data) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2">
        <p className="text-sm text-neutral-400">This trip is not shared.</p>
        <p className="text-[10px] text-neutral-700">The link may have been disabled.</p>
      </div>
    );
  }

  const { trip, bookings, costs } = data;
  const center = data.points[0];

  return (
    <div className="mx-auto h-full max-w-4xl overflow-y-auto p-6 sm:p-8">
      <p className="text-[10px] tracking-[0.3em] text-neutral-700">REISE · SHARED TRIP</p>

      <div className="mt-4 mb-8">
        <h1 className="text-3xl font-thin tracking-[0.05em] text-neutral-100">{trip.title}</h1>
        {trip.country && <p className="mt-1 text-xs tracking-wide text-neutral-500">{trip.country}</p>}
        {(trip.start_date || trip.end_date) && (
          <p className="mt-2 text-xs text-neutral-700">
            {trip.start_date ? fmtDate(trip.start_date) : ""}
            {trip.end_date ? ` — ${fmtDate(trip.end_date)}` : ""}
          </p>
        )}
        {trip.notes && <p className="mt-4 max-w-xl text-sm leading-relaxed text-neutral-500">{trip.notes}</p>}
      </div>

      {data.points.length > 0 && (
        <div className="mb-10 h-72 overflow-hidden rounded border border-neutral-800">
          <MapView
            latitude={center?.lat}
            longitude={center?.lng}
            zoom={6}
            places={mapPlaces}
          />
        </div>
      )}

      <div className="space-y-10">
        {orderedDays.length > 0 && (
          <section>
            <h2 className="mb-4 text-xs tracking-[0.2em] text-neutral-600">ITINERARY</h2>
            <div className="space-y-5">
              {orderedDays.map((day) => (
                <div key={day || "unscheduled"} className="border border-neutral-800">
                  <div className="border-b border-neutral-900 px-4 py-2">
                    <p className="text-[10px] tracking-[0.2em] text-neutral-500 uppercase">
                      {day === "" ? "UNSCHEDULED" : dayLabel(day)}
                    </p>
                  </div>
                  <div className="divide-y divide-neutral-900">
                    {(itineraryByDay.get(day) ?? []).map((item) => (
                      <div key={item.id} className="flex items-start gap-3 px-4 py-2.5">
                        <span className="w-12 shrink-0 text-[10px] font-mono text-neutral-600">
                          {item.start_time ? item.start_time.slice(0, 5) : "—"}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm text-neutral-300">{item.title}</p>
                            <span className="text-[9px] uppercase tracking-wider text-neutral-600">{item.item_type}</span>
                          </div>
                          {item.place_name && <p className="text-[10px] text-neutral-700">{item.place_name}</p>}
                          {item.notes && <p className="mt-0.5 text-[10px] text-neutral-600">{item.notes}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {bookings.length > 0 && (
          <section>
            <h2 className="mb-4 text-xs tracking-[0.2em] text-neutral-600">BOOKINGS</h2>
            <div className="space-y-2">
              {bookings.map((booking) => (
                <div key={booking.id} className="border-l-2 border-neutral-800 pl-4 py-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[9px] uppercase tracking-wider text-neutral-600">{booking.booking_type}</span>
                    <p className="text-sm text-neutral-300">{booking.title}</p>
                    <span className="text-[9px] uppercase tracking-wider text-neutral-700">{booking.status}</span>
                  </div>
                  <div className="flex flex-wrap gap-x-4 text-[10px] text-neutral-600">
                    {booking.provider && <span>{booking.provider}</span>}
                    {booking.from_location && <span>{booking.from_location}{booking.to_location ? ` → ${booking.to_location}` : ""}</span>}
                    {booking.location && <span>{booking.location}</span>}
                    {booking.starts_at && <span>{new Date(booking.starts_at).toLocaleString("de-CH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span>}
                    {booking.price != null && <span>{booking.price.toFixed(2)} {booking.currency}</span>}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {costs && costs.participants.length > 0 && (
          <section>
            <div className="mb-4 flex items-baseline justify-between">
              <h2 className="text-xs tracking-[0.2em] text-neutral-600">COSTS</h2>
              <p className="text-sm font-thin text-neutral-300">
                {costs.total.toFixed(2)} <span className="text-[10px] text-neutral-600">{costs.currency}</span>
              </p>
            </div>
            <div className="space-y-1">
              {costs.participants.map((p) => (
                <div key={p.participant_id} className="flex items-center justify-between text-[11px]">
                  <span className="text-neutral-400">{p.name}</span>
                  <span className={p.balance > 0.004 ? "text-emerald-600" : p.balance < -0.004 ? "text-rose-600" : "text-neutral-600"}>
                    {p.balance >= 0 ? "+" : ""}{p.balance.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
            {costs.settlements.length > 0 && (
              <div className="mt-3 border-t border-neutral-900 pt-3">
                <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">SETTLE UP</p>
                {costs.settlements.map((s, i) => (
                  <p key={i} className="text-[11px] text-neutral-500">
                    <span className="text-neutral-300">{s.from_name}</span> pays{" "}
                    <span className="text-neutral-300">{s.to_name}</span>{" "}
                    <span className="text-neutral-400">{s.amount.toFixed(2)} {costs.currency}</span>
                  </p>
                ))}
              </div>
            )}
          </section>
        )}

        {packingByCategory.length > 0 && (
          <section>
            <h2 className="mb-4 text-xs tracking-[0.2em] text-neutral-600">PACKING</h2>
            <div className="space-y-3">
              {packingByCategory.map(([category, items]) => (
                <div key={category}>
                  <p className="mb-1 text-[9px] uppercase tracking-[0.2em] text-neutral-700">{category}</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1">
                    {items.map((item) => (
                      <span key={item.id} className={`text-xs ${item.is_packed ? "text-neutral-700 line-through" : "text-neutral-400"}`}>
                        {item.is_packed ? "✓ " : "· "}{item.name}
                        {item.quantity > 1 ? ` ×${item.quantity}` : ""}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <p className="mt-12 text-center text-[10px] tracking-wider text-neutral-800">Shared with REISE</p>
    </div>
  );
}
