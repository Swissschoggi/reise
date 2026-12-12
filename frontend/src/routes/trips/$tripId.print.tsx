import { useMemo } from "react";
import { Link, useParams } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type {
  Booking,
  CostSummary,
  ItineraryItem,
  PackingItem,
  TripRead,
} from "@/lib/types";

function fmtDay(day: string): string {
  return new Date(`${day}T00:00:00`).toLocaleDateString("de-CH", {
    weekday: "long", day: "numeric", month: "long", year: "numeric",
  });
}

export default function TripPrintPage() {
  const { token } = useAuth();
  const { tripId } = useParams({ from: "/trips/$tripId/print" });

  const { data: trip } = useQuery<TripRead>({
    queryKey: ["trip", tripId],
    queryFn: () => api.getJson(`/v1/trips/${tripId}`, token),
    enabled: !!token,
  });
  const { data: itineraryData } = useQuery<ItineraryItem[]>({
    queryKey: ["itinerary", tripId],
    queryFn: () => api.getJson(`/v1/itinerary?trip_id=${tripId}`, token),
    enabled: !!token,
  });
  const { data: bookingData } = useQuery<Booking[]>({
    queryKey: ["bookings", tripId],
    queryFn: () => api.getJson(`/v1/bookings?trip_id=${tripId}`, token),
    enabled: !!token,
  });
  const { data: packingData } = useQuery<PackingItem[]>({
    queryKey: ["packing", tripId],
    queryFn: () => api.getJson(`/v1/packing?trip_id=${tripId}`, token),
    enabled: !!token,
  });
  const { data: costs } = useQuery<CostSummary>({
    queryKey: ["cost-summary", tripId],
    queryFn: () => api.getJson(`/v1/costs/summary?trip_id=${tripId}`, token),
    enabled: !!token,
  });

  const itinerary = Array.isArray(itineraryData) ? itineraryData : [];
  const bookings = Array.isArray(bookingData) ? bookingData : [];
  const packing = Array.isArray(packingData) ? packingData : [];

  const days = useMemo(() => {
    const map = new Map<string, ItineraryItem[]>();
    for (const item of itinerary) {
      const key = item.day ?? "";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(item);
    }
    const keys = [...map.keys()].filter((k) => k !== "").sort();
    if (map.has("")) keys.push("");
    return keys.map((key) => ({ key, items: map.get(key)! }));
  }, [itinerary]);

  const packingByCategory = useMemo(() => {
    const map = new Map<string, PackingItem[]>();
    for (const item of packing) {
      if (!map.has(item.category)) map.set(item.category, []);
      map.get(item.category)!.push(item);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [packing]);

  if (!trip) {
    return <div className="flex h-full items-center justify-center text-xs text-neutral-700">Loading...</div>;
  }

  return (
    <div className="print-page mx-auto h-full max-w-3xl overflow-y-auto bg-white p-8 text-neutral-900">
      <div className="no-print mb-6 flex items-center justify-between">
        <Link to="/trips/$tripId" params={{ tripId }} className="text-[10px] tracking-wider text-neutral-500 hover:text-neutral-800">
          ← BACK TO TRIP
        </Link>
        <button
          onClick={() => window.print()}
          className="border border-neutral-300 px-4 py-2 text-[10px] tracking-[0.2em] text-neutral-700 hover:border-neutral-500"
        >
          PRINT / SAVE AS PDF
        </button>
      </div>

      <header className="mb-8 border-b-2 border-neutral-900 pb-4">
        <p className="text-[10px] tracking-[0.3em] text-neutral-500">REISE · TRIP PLAN</p>
        <h1 className="mt-2 text-3xl font-light">{trip.title}</h1>
        {trip.country && <p className="mt-1 text-sm text-neutral-600">{trip.country}</p>}
        {(trip.start_date || trip.end_date) && (
          <p className="mt-1 text-xs text-neutral-500">
            {trip.start_date ? fmtDay(trip.start_date) : ""}
            {trip.end_date ? ` — ${fmtDay(trip.end_date)}` : ""}
          </p>
        )}
        {trip.notes && <p className="mt-3 max-w-xl text-sm leading-relaxed text-neutral-700">{trip.notes}</p>}
      </header>

      {days.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-xs font-semibold tracking-[0.2em] text-neutral-500">ITINERARY</h2>
          <div className="space-y-4">
            {days.map(({ key, items }) => (
              <div key={key || "unscheduled"} className="break-inside-avoid">
                <h3 className="border-b border-neutral-300 pb-1 text-sm font-medium">
                  {key === "" ? "Unscheduled" : fmtDay(key)}
                </h3>
                <div className="mt-1">
                  {items.map((item) => (
                    <div key={item.id} className="flex gap-3 py-1 text-sm">
                      <span className="w-14 shrink-0 font-mono text-xs text-neutral-500">
                        {item.start_time ? item.start_time.slice(0, 5) : ""}
                      </span>
                      <div>
                        <span>{item.title}</span>
                        <span className="ml-2 text-[10px] uppercase tracking-wider text-neutral-400">{item.item_type}</span>
                        {item.notes && <p className="text-xs text-neutral-500">{item.notes}</p>}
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
        <section className="mb-8">
          <h2 className="mb-3 text-xs font-semibold tracking-[0.2em] text-neutral-500">BOOKINGS</h2>
          <div className="space-y-2">
            {bookings.map((booking) => (
              <div key={booking.id} className="break-inside-avoid border-l-2 border-neutral-300 pl-3">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="text-[10px] uppercase tracking-wider text-neutral-500">{booking.booking_type}</span>
                  <span className="text-sm font-medium">{booking.title}</span>
                  <span className="text-[10px] uppercase tracking-wider text-neutral-400">{booking.status}</span>
                </div>
                <div className="flex flex-wrap gap-x-4 text-xs text-neutral-600">
                  {booking.provider && <span>{booking.provider}</span>}
                  {booking.confirmation_code && <span className="font-mono">{booking.confirmation_code}</span>}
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
        <section className="mb-8">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-xs font-semibold tracking-[0.2em] text-neutral-500">COSTS</h2>
            <p className="text-sm">{costs.total.toFixed(2)} {costs.currency}</p>
          </div>
          <table className="w-full max-w-md text-sm">
            <thead>
              <tr className="border-b border-neutral-300 text-left text-[10px] uppercase tracking-wider text-neutral-500">
                <th className="py-1">Person</th>
                <th className="py-1 text-right">Paid</th>
                <th className="py-1 text-right">Owed</th>
                <th className="py-1 text-right">Balance</th>
              </tr>
            </thead>
            <tbody>
              {costs.participants.map((p) => (
                <tr key={p.participant_id} className="border-b border-neutral-100">
                  <td className="py-1">{p.name}</td>
                  <td className="py-1 text-right">{p.paid.toFixed(2)}</td>
                  <td className="py-1 text-right">{p.owed.toFixed(2)}</td>
                  <td className="py-1 text-right">{p.balance.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {costs.settlements.length > 0 && (
            <div className="mt-2 text-xs text-neutral-600">
              {costs.settlements.map((s, i) => (
                <p key={i}>{s.from_name} pays {s.to_name} {s.amount.toFixed(2)} {costs.currency}</p>
              ))}
            </div>
          )}
        </section>
      )}

      {packingByCategory.length > 0 && (
        <section className="mb-8">
          <h2 className="mb-3 text-xs font-semibold tracking-[0.2em] text-neutral-500">PACKING</h2>
          <div className="space-y-2">
            {packingByCategory.map(([category, items]) => (
              <div key={category} className="break-inside-avoid">
                <p className="text-[10px] uppercase tracking-wider text-neutral-500">{category}</p>
                <p className="text-sm text-neutral-700">
                  {items.map((item) => `${item.is_packed ? "☑" : "☐"} ${item.name}${item.quantity > 1 ? ` ×${item.quantity}` : ""}`).join("   ")}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      <footer className="mt-12 border-t border-neutral-200 pt-3 text-[10px] tracking-wider text-neutral-400">
        Generated by REISE
      </footer>
    </div>
  );
}
