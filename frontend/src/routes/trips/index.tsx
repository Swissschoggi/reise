import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

interface TripSummary {
  id: string;
  title: string;
  start_date: string | null;
  end_date: string | null;
}

export default function TripsPage() {
  const { token } = useAuth();
  const { data: trips, isLoading } = useQuery<TripSummary[]>({
    queryKey: ["trips"],
    queryFn: () => api.get("/v1/trips", token).then((r) => r.json()),
    enabled: !!token,
  });

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-xs tracking-widest text-neutral-600">LOADING...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6">
      <h1 className="text-xl font-light tracking-widest text-neutral-100">TRIPS</h1>
      <div className="space-y-1">
        {trips?.map((trip) => (
          <Link
            key={trip.id}
            to="/trips/$tripId"
            params={{ tripId: trip.id }}
            className="group flex items-center justify-between border-b border-neutral-900 px-2 py-4 hover:border-neutral-700 transition-colors"
          >
            <span className="text-sm text-neutral-300 group-hover:text-white transition-colors">{trip.title}</span>
            <span className="text-xs text-neutral-600">
              {trip.start_date && new Date(trip.start_date).toLocaleDateString("de-CH", { day: "numeric", month: "short", year: "numeric" })}
            </span>
          </Link>
        ))}
        {trips?.length === 0 && (
          <p className="py-12 text-center text-xs text-neutral-600">NO TRIPS YET</p>
        )}
      </div>
    </div>
  );
}
