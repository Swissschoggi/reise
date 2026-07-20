import { useEffect, useRef } from "react";
import maplibregl from "maplibre-gl";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { PlaceSummary } from "@/lib/types";

interface MapViewProps {
  latitude?: number;
  longitude?: number;
  zoom?: number;
  onMapClick?: (lat: number, lng: number) => void;
  selectedPlaceId?: string | null;
  places?: PlaceSummary[];
}

export function MapView({
  latitude = 46.818,
  longitude = 8.227,
  zoom = 8,
  onMapClick,
  selectedPlaceId,
  places: externalPlaces,
}: MapViewProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<maplibregl.Marker[]>([]);
  const { token } = useAuth();
  const navigate = useNavigate();

  const { data: fetchedPlaces } = useQuery<PlaceSummary[]>({
    queryKey: ["places"],
    queryFn: () => api.get("/v1/places", token).then((r) => r.json()),
    enabled: !!token && !externalPlaces,
  });

  const places = externalPlaces ?? fetchedPlaces ?? [];

  useEffect(() => {
    if (mapContainer.current && !mapRef.current) {
      const map = new maplibregl.Map({
        container: mapContainer.current,
        style: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
        center: [longitude, latitude],
        zoom,
      });

      map.addControl(new maplibregl.NavigationControl(), "top-right");

      if (onMapClick) {
        map.on("click", (e) => {
          onMapClick(e.lngLat.lat, e.lngLat.lng);
        });
      }

      mapRef.current = map;
    }

    return () => {
      markersRef.current.forEach((m) => m.remove());
      markersRef.current = [];
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !map.isStyleLoaded()) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    places.forEach((place) => {
      const el = document.createElement("div");
      const isSelected = place.id === selectedPlaceId;
      el.className = [
        "h-3 w-3 rounded-full transition-all duration-300 cursor-pointer",
        isSelected ? "bg-white scale-150" : "bg-neutral-500 hover:scale-125",
      ].join(" ");
      el.title = place.name;

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([place.lng, place.lat])
        .setPopup(
          new maplibregl.Popup({
            offset: 12,
            className: "reise-popup",
          }).setHTML(
            `<div style="font-family:system-ui;font-size:13px;color:#a3a3a3;background:#0a0a0a;padding:8px 12px;border:1px solid #262626">
              <span style="color:#f5f5f5;font-weight:400">${place.name}</span>
              ${place.country ? `<span style="color:#525252;margin-left:6px">${place.country}</span>` : ""}
            </div>`
          )
        )
        .addTo(map);

      el.addEventListener("click", () => {
        navigate({ to: "/places/$placeId", params: { placeId: place.id } });
      });

      markersRef.current.push(marker);
    });
  }, [places, selectedPlaceId]);

  return <div ref={mapContainer} className="h-full w-full" />;
}
