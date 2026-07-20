import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "@tanstack/react-router";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

interface TripRead {
  id: string;
  title: string;
  notes: string | null;
  start_date: string | null;
  end_date: string | null;
  place_id: string;
  created_at: string;
}

export default function TripPage() {
  const { tripId } = useParams({ from: "/trips/$tripId" });
  const { token } = useAuth();

  const { data: trip, isLoading } = useQuery<TripRead>({
    queryKey: ["trip", tripId],
    queryFn: () => api.get(`/v1/trips/${tripId}`, token).then((r) => r.json()),
    enabled: !!token,
  });

  if (isLoading || !trip) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-xs tracking-widest text-neutral-600">LOADING...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8 p-6">
      <Link to="/trips" className="text-xs tracking-widest text-neutral-600 hover:text-neutral-400 transition-colors">
        ← BACK
      </Link>
      <div>
        <h1 className="text-2xl font-light tracking-wider text-neutral-100">{trip.title}</h1>
        {trip.start_date && (
          <p className="mt-1 text-xs tracking-wider text-neutral-600">
            {new Date(trip.start_date).toLocaleDateString("de-CH", { day: "numeric", month: "long", year: "numeric" })}
            {trip.end_date && ` — ${new Date(trip.end_date).toLocaleDateString("de-CH", { day: "numeric", month: "long", year: "numeric" })}`}
          </p>
        )}
      </div>
      {trip.notes && (
        <p className="text-sm leading-relaxed text-neutral-400">{trip.notes}</p>
      )}
    </div>
  );
}
