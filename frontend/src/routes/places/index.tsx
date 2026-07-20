import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { api } from "@/lib/api";
import type { PlaceSummary } from "@/lib/types";

export default function PlacesPage() {
  const { data: places, isLoading } = useQuery<PlaceSummary[]>({
    queryKey: ["places"],
    queryFn: () => api.get("/v1/places").then((r) => r.json()),
  });

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center text-neutral-500">
        Loading places…
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4 p-6">
      <h1 className="text-2xl font-bold">Places</h1>
      <div className="space-y-2">
        {places?.map((place) => (
          <Link
            key={place.id}
            to="/places/$placeId"
            params={{ placeId: place.id }}
            className="block rounded-lg border border-neutral-800 p-4 transition-colors hover:border-neutral-600"
          >
            <span className="font-medium">{place.name}</span>
            {place.country && (
              <span className="ml-2 text-sm text-neutral-500">
                {place.country}
              </span>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
