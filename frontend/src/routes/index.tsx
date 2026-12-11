import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { PlaceSummary, TripSummary, JournalEntry, ExpenseRead } from "@/lib/types";

export default function HomePage() {
  const { token, user } = useAuth();

  const { data: places } = useQuery<PlaceSummary[]>({
    queryKey: ["places"],
    queryFn: () => api.getJson("/v1/places", token),
    enabled: !!token,
  });

  const { data: trips } = useQuery<TripSummary[]>({
    queryKey: ["trips"],
    queryFn: () => api.getJson("/v1/trips", token),
    enabled: !!token,
  });

  const { data: journal } = useQuery<JournalEntry[]>({
    queryKey: ["journal"],
    queryFn: () => api.getJson("/v1/journal", token),
    enabled: !!token,
  });

  const { data: expenses } = useQuery<ExpenseRead[]>({
    queryKey: ["expenses"],
    queryFn: () => api.getJson("/v1/expenses", token),
    enabled: !!token,
  });

  const placeList = Array.isArray(places) ? places : [];
  const tripList = Array.isArray(trips) ? trips : [];
  const journalList = Array.isArray(journal) ? journal : [];
  const expenseList = Array.isArray(expenses) ? expenses : [];
  const totalExpenses = expenseList.reduce((s, e) => s + e.amount, 0);
  const recentPlaces = placeList.slice(-5).reverse();
  const recentEntries = journalList.slice(-3).reverse();

  return (
    <div className="mx-auto max-w-3xl h-full overflow-y-auto p-8">
      <div className="mb-10">
        <p className="text-[10px] tracking-[0.2em] text-neutral-700 mb-1">
          {new Date().toLocaleDateString("de-CH", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).toUpperCase()}
        </p>
        <h1 className="text-3xl font-thin tracking-[0.05em] text-neutral-100">
          {user?.display_name || user?.username || "Reise"}
        </h1>
      </div>

      <div className="mb-10 grid grid-cols-4 gap-6">
        <Link to="/places" className="group">
          <p className="text-2xl font-thin text-neutral-100 group-hover:text-white transition-colors">{placeList.length}</p>
          <p className="text-[10px] tracking-[0.2em] text-neutral-700 mt-1">PLACES</p>
        </Link>
        <Link to="/trips" className="group">
          <p className="text-2xl font-thin text-neutral-100 group-hover:text-white transition-colors">{tripList.length}</p>
          <p className="text-[10px] tracking-[0.2em] text-neutral-700 mt-1">TRIPS</p>
        </Link>
        <Link to="/journal" className="group">
          <p className="text-2xl font-thin text-neutral-100 group-hover:text-white transition-colors">{journalList.length}</p>
          <p className="text-[10px] tracking-[0.2em] text-neutral-700 mt-1">ENTRIES</p>
        </Link>
        <Link to="/expenses" className="group">
          <p className="text-2xl font-thin text-neutral-100 group-hover:text-white transition-colors">{totalExpenses.toFixed(0)}</p>
          <p className="text-[10px] tracking-[0.2em] text-neutral-700 mt-1">CHF</p>
        </Link>
      </div>

      <div className="mb-10 flex gap-3">
        <Link to="/places" className="border border-neutral-800 px-5 py-3 text-[10px] tracking-[0.15em] text-neutral-500 hover:border-neutral-600 hover:text-neutral-300 transition-all">
          + NEW PLACE
        </Link>
        <Link to="/trips" className="border border-neutral-800 px-5 py-3 text-[10px] tracking-[0.15em] text-neutral-500 hover:border-neutral-600 hover:text-neutral-300 transition-all">
          + NEW TRIP
        </Link>
        <Link to="/journal" className="border border-neutral-800 px-5 py-3 text-[10px] tracking-[0.15em] text-neutral-500 hover:border-neutral-600 hover:text-neutral-300 transition-all">
          + NEW ENTRY
        </Link>
      </div>

      <div className="space-y-10">
        <section>
          <h2 className="text-xs tracking-[0.2em] text-neutral-600 mb-4">RECENT PLACES</h2>
          <div className="space-y-1">
            {recentPlaces?.map((place) => (
              <Link
                key={place.id}
                to="/places/$placeId"
                params={{ placeId: place.id }}
                className="group flex items-center justify-between border-b border-neutral-900 py-3 hover:border-neutral-700 transition-colors"
              >
                <p className="text-sm text-neutral-400 group-hover:text-neutral-200 transition-colors">{place.name}</p>
                <p className="text-[10px] text-neutral-700">
                  {[place.country, place.region].filter(Boolean).join(" · ") || "—"}
                </p>
              </Link>
            ))}
          </div>
        </section>

        <section>
          <h2 className="text-xs tracking-[0.2em] text-neutral-600 mb-4">RECENT JOURNAL ENTRIES</h2>
          <div className="space-y-4">
            {recentEntries?.map((entry) => {
              const place = placeList.find((p) => p.id === entry.place_id);
              return (
                <div key={entry.id} className="border-l-2 border-neutral-800 pl-4">
                  <p className="text-sm text-neutral-400">{entry.title}</p>
                  <p className="mt-1 text-xs text-neutral-700 line-clamp-2">{entry.content}</p>
                  <div className="mt-1 flex items-center gap-3 text-[10px] text-neutral-800">
                    {place?.name && <span>{place.name}</span>}
                    {entry.date && <span>{new Date(entry.date).toLocaleDateString("de-CH")}</span>}
                  </div>
                </div>
              );
            })}
            {(!recentEntries || recentEntries.length === 0) && (
              <p className="text-xs text-neutral-800 italic">No entries yet</p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
