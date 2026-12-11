import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { MediaItem, PlaceSummary } from "@/lib/types";
import { Lightbox } from "@/components/ui/Lightbox";

export default function MediaPage() {
  const { token } = useAuth();
  const qc = useQueryClient();
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [filterPlace, setFilterPlace] = useState("");
  const [favOnly, setFavOnly] = useState(false);

  const { data: allPhotos } = useQuery<MediaItem[]>({
    queryKey: ["media", "all"],
    queryFn: () => api.get("/v1/media", token).then((r) => r.json()),
    enabled: !!token,
  });

  const { data: places } = useQuery<PlaceSummary[]>({
    queryKey: ["places"],
    queryFn: () => api.get("/v1/places", token).then((r) => r.json()),
    enabled: !!token,
  });

  const updatePhoto = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      api.patch(`/v1/media/${id}`, data, token),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["media", "all"] }),
  });

  const deletePhoto = useMutation({
    mutationFn: (id: string) => api.delete(`/v1/media/${id}`, token),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["media", "all"] }),
  });

  const placeMap = new Map((places ?? []).map((p) => [p.id, p]));

  let photos = allPhotos ?? [];
  if (favOnly) photos = photos.filter((p) => p.is_favorite);
  if (filterPlace) photos = photos.filter((p) => p.place_id === filterPlace);

  const current = lightboxIdx != null ? photos[lightboxIdx] : null;

  return (
    <div className="mx-auto max-w-6xl h-full overflow-y-auto p-8">
      <h1 className="text-xl font-thin tracking-[0.05em] text-neutral-100 mb-6">MEDIA</h1>

      <div className="mb-6 flex items-center gap-4">
        <select value={filterPlace} onChange={(e) => setFilterPlace(e.target.value)}
          className="border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 focus:border-neutral-600 focus:outline-none">
          <option value="">All places</option>
          {(places ?? []).map((p) => (
            <option key={p.id} value={p.id}>{p.name}</option>
          ))}
        </select>
        <button onClick={() => setFavOnly(!favOnly)}
          className={`text-[10px] tracking-wider transition-colors ${favOnly ? "text-yellow-500" : "text-neutral-700 hover:text-neutral-500"}`}>
          {favOnly ? "★ FAVORITES" : "☆ ALL"}
        </button>
        <span className="text-[10px] text-neutral-700">{photos.length} photos</span>
      </div>

      {photos.length > 0 ? (
        <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 gap-2">
          {photos.map((p, idx) => (
            <div key={p.id} className="group relative aspect-square overflow-hidden rounded-md border border-neutral-800">
              <img src={`/${p.file_key}`} alt={p.filename}
                className="h-full w-full object-cover cursor-pointer"
                onClick={() => setLightboxIdx(idx)} />
              {p.is_favorite && <span className="absolute top-1 left-1 text-[9px] text-yellow-500">★</span>}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <p className="text-[8px] text-white/70 truncate">{placeMap.get(p.place_id)?.name ?? "—"}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-neutral-800 italic">No photos found</p>
      )}

      {current && (
        <div onClick={() => setLightboxIdx(null)}>
          <Lightbox
            src={`/${current.file_key}`}
            onClose={() => setLightboxIdx(null)}
            onPrev={() => setLightboxIdx((lightboxIdx! - 1 + photos.length) % photos.length)}
            onNext={() => setLightboxIdx((lightboxIdx! + 1) % photos.length)}
            hasPrev={photos.length > 1}
            hasNext={photos.length > 1}
          />
          <div className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-center gap-4 bg-black/70 p-3"
            onClick={(e) => e.stopPropagation()}>
            <span className="text-[10px] text-neutral-600">{placeMap.get(current.place_id)?.name ?? "—"}</span>
            <button onClick={() => updatePhoto.mutate({ id: current.id, data: { is_favorite: !current.is_favorite } })}
              className={`text-sm ${current.is_favorite ? "text-yellow-500" : "text-neutral-500"} hover:text-yellow-400 transition-colors`}>
              {current.is_favorite ? "★" : "☆"}
            </button>
            <button onClick={() => { if (confirm("Delete?")) deletePhoto.mutate(current.id); }}
              className="text-[10px] text-neutral-600 hover:text-red-400 transition-colors">DELETE</button>
            <span className="text-[10px] text-neutral-700">{lightboxIdx! + 1} / {photos.length}</span>
          </div>
        </div>
      )}
    </div>
  );
}
