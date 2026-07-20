import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { MapView } from "@/components/map/MapView";
import { api } from "@/lib/api";
import type { PlaceRead } from "@/lib/types";

export default function PlacePage() {
  const { placeId } = useParams({ from: "/places/$placeId" });

  const { data: place, isLoading } = useQuery<PlaceRead>({
    queryKey: ["place", placeId],
    queryFn: () => api.get(`/v1/places/${placeId}`).then((r) => r.json()),
  });

  if (isLoading || !place) {
    return (
      <div className="flex h-full items-center justify-center text-neutral-500">
        Loading…
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="h-1/2 min-h-[300px]">
        <MapView
          latitude={place.lat}
          longitude={place.lng}
          zoom={12}
        />
      </div>
      <div className="flex-1 overflow-y-auto p-6">
        <h1 className="text-3xl font-bold">{place.name}</h1>
        <p className="mt-1 text-sm text-neutral-500">
          {place.country}{place.region ? ` · ${place.region}` : ""}
        </p>
        {place.description && (
          <p className="mt-4 text-neutral-300">{place.description}</p>
        )}
      </div>
    </div>
  );
}
