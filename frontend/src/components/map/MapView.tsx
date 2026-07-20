import { useRef } from "react";
import maplibregl from "maplibre-gl";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { PlaceSummary } from "@/lib/types";

interface MapViewProps {
  latitude?: number;
  longitude?: number;
  zoom?: number;
}

function PlaceMarker({
  map,
  place,
}: {
  map: maplibregl.Map;
  place: PlaceSummary;
}) {
  const el = document.createElement("div");
  el.className =
    "h-3 w-3 rounded-full bg-blue-500 border-2 border-white shadow-md cursor-pointer";
  el.title = place.name;

  const marker = new maplibregl.Marker({ element: el })
    .setLngLat([place.lng, place.lat])
    .setPopup(new maplibregl.Popup().setHTML(`<b>${place.name}</b>`))
    .addTo(map);

  return () => marker.remove();
}

export function MapView({
  latitude = 46.818,
  longitude = 8.227,
  zoom = 8,
}: MapViewProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);

  const { data: places } = useQuery<PlaceSummary[]>({
    queryKey: ["places"],
    queryFn: () => api.get("/v1/places").then((r) => r.json()),
  });

  if (!mapRef.current && mapContainer.current) {
    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
      center: [longitude, latitude],
      zoom,
    });

    map.addControl(new maplibregl.NavigationControl(), "top-right");
    mapRef.current = map;

    places?.forEach((p) => PlaceMarker({ map, place: p }));
  }

  return <div ref={mapContainer} className="h-full w-full" />;
}
