import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "@tanstack/react-router";
import { MapView } from "@/components/map/MapView";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { PlaceRead } from "@/lib/types";

export default function PlacePage() {
  const { placeId } = useParams({ from: "/places/$placeId" });
  const { token } = useAuth();

  const { data: place, isLoading } = useQuery<PlaceRead>({
    queryKey: ["place", placeId],
    queryFn: () => api.get(`/v1/places/${placeId}`, token).then((r) => r.json()),
    enabled: !!token,
  });

  if (isLoading || !place) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-xs tracking-widest text-neutral-600">LOADING...</p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="h-1/2 min-h-[250px] relative">
        <MapView
          latitude={place.lat}
          longitude={place.lng}
          zoom={12}
          places={[place]}
          selectedPlaceId={place.id}
        />
      </div>
      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-2xl space-y-6 p-6">
          <Link to="/places" className="text-xs tracking-widest text-neutral-600 hover:text-neutral-400 transition-colors">
            ← BACK
          </Link>
          <div>
            <h1 className="text-2xl font-light tracking-wider text-neutral-100">{place.name}</h1>
            <p className="mt-1 text-xs tracking-wider text-neutral-600">
              {place.country}{place.region ? ` · ${place.region}` : ""}
              {place.elevation ? ` · ${place.elevation}m` : ""}
            </p>
          </div>
          {place.description && (
            <p className="text-sm leading-relaxed text-neutral-400">{place.description}</p>
          )}
        </div>
      </div>
    </div>
  );
}
