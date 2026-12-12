import { useEffect, useRef, useImperativeHandle, forwardRef } from "react";
import maplibregl from "maplibre-gl";
import type { PlaceSummary } from "@/lib/types";

function colorFromId(id: string, overrideColor?: string | null): string {
  if (overrideColor) return overrideColor;
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = id.charCodeAt(i) + ((hash << 5) - hash);
  }
  const hue = ((hash % 360) + 360) % 360;
  return `hsla(${hue}, 70%, 55%, 0.9)`;
}

interface MapViewProps {
  latitude?: number;
  longitude?: number;
  zoom?: number;
  places?: PlaceSummary[];
  track?: { lat: number; lng: number }[];
  selectedPlaceId?: string | null;
  onPlaceClick?: (place: PlaceSummary) => void;
  onMapClick?: (lat: number, lng: number) => void;
}

export interface MapViewHandle {
  flyTo: (lat: number, lng: number, zoom?: number) => void;
}

export const MapView = forwardRef<MapViewHandle, MapViewProps>(function MapView(
  { latitude = 46.818, longitude = 8.227, zoom = 8, places = [], track, selectedPlaceId, onPlaceClick, onMapClick },
  ref,
) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<Map<string, maplibregl.Marker>>(new Map());
  const initializedRef = useRef(false);

  useImperativeHandle(ref, () => ({
    flyTo(lat: number, lng: number, z?: number) {
      mapRef.current?.flyTo({ center: [lng, lat], zoom: z ?? 10, duration: 1200 });
    },
  }));

  useEffect(() => {
    if (mapContainer.current && !initializedRef.current) {
      initializedRef.current = true;
      const map = new maplibregl.Map({
        container: mapContainer.current,
        style: "https://basemaps.cartocdn.com/gl/dark-matter-gl-style/style.json",
        center: [longitude, latitude],
        zoom,
      });
      map.addControl(new maplibregl.NavigationControl(), "top-right");
      map.on("click", (e) => {
        if (onMapClick && !e.originalEvent.defaultPrevented) {
          onMapClick(e.lngLat.lat, e.lngLat.lng);
        }
      });
      mapRef.current = map;
    }
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !initializedRef.current) return;

    const markers = markersRef.current;
    const newIds = new Set(places.map((p) => p.id));

    markers.forEach((marker, id) => {
      if (!newIds.has(id)) {
        marker.remove();
        markers.delete(id);
      }
    });

    places.forEach((place) => {
      if (markers.has(place.id)) return;

      const el = document.createElement("div");
      const color = colorFromId(place.id, place.color);
      el.style.cssText = `width:12px;height:12px;border-radius:50%;cursor:pointer;background-color:${color};box-shadow:0 0 6px ${color};`;
      el.title = place.name;

      el.dataset.placeId = place.id;

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([place.lng, place.lat])
        .addTo(map);

      el.addEventListener("click", (e) => {
        e.stopPropagation();
        onPlaceClick?.(place);
      });

      markers.set(place.id, marker);
    });
  }, [places, onPlaceClick]);

  useEffect(() => {
    const placeMap = new Map(places.map((p) => [p.id, p]));
    markersRef.current.forEach((marker, id) => {
      const el = marker.getElement();
      if (id === selectedPlaceId) {
        el.style.cssText = "width:24px;height:24px;border-radius:50%;cursor:pointer;background-color:#ffffff;box-shadow:0 0 20px rgba(255,255,255,0.6);transform:scale(2);";
      } else {
        const place = placeMap.get(id);
        const color = colorFromId(id, place?.color);
        el.style.cssText = `width:12px;height:12px;border-radius:50%;cursor:pointer;background-color:${color};box-shadow:0 0 6px ${color};`;
      }
    });
  }, [selectedPlaceId, places]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const apply = () => {
      if (!track || track.length < 2) {
        if (map.getLayer("track-line")) map.removeLayer("track-line");
        if (map.getSource("track")) map.removeSource("track");
        return;
      }

      const data = {
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: track.map((point) => [point.lng, point.lat]),
        },
      };

      const source = map.getSource("track") as maplibregl.GeoJSONSource | undefined;
      if (source) {
        source.setData(data as never);
      } else {
        map.addSource("track", { type: "geojson", data: data as never });
        map.addLayer({
          id: "track-line",
          type: "line",
          source: "track",
          layout: { "line-join": "round", "line-cap": "round" },
          paint: { "line-color": "#f5f5f5", "line-width": 2, "line-opacity": 0.85 },
        });
      }

      const bounds = new maplibregl.LngLatBounds();
      track.forEach((point) => bounds.extend([point.lng, point.lat]));
      map.fitBounds(bounds, { padding: 40, duration: 0, maxZoom: 14 });
    };

    if (map.isStyleLoaded()) apply();
    else map.once("load", apply);
  }, [track]);

  return <div ref={mapContainer} className="h-full w-full" />;
});
