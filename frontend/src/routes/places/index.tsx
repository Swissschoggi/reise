import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { PlaceSummary } from "@/lib/types";

export default function PlacesPage() {
  const { token } = useAuth();
  const { data: places, isLoading } = useQuery<PlaceSummary[]>({
    queryKey: ["places"],
    queryFn: () => api.get("/v1/places", token).then((r) => r.json()),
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
      <h1 className="text-xl font-light tracking-widest text-neutral-100">PLACES</h1>
      <div className="space-y-1">
        {places?.map((place) => (
          <Link
            key={place.id}
            to="/places/$placeId"
            params={{ placeId: place.id }}
            className="group flex items-center justify-between border-b border-neutral-900 px-2 py-4 hover:border-neutral-700 transition-colors"
          >
            <div className="flex items-baseline gap-3">
              <span className="text-sm text-neutral-300 group-hover:text-white transition-colors">{place.name}</span>
            </div>
            <span className="text-xs text-neutral-600">
              {place.country}{place.region ? ` / ${place.region}` : ""}
            </span>
          </Link>
        ))}
        {places?.length === 0 && (
          <p className="py-12 text-center text-xs text-neutral-600">NO PLACES YET</p>
        )}
      </div>
    </div>
  );
}
