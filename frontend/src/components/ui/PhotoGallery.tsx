import { useRef, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { MediaItem } from "@/lib/types";
import { Lightbox } from "./Lightbox";

export function PhotoGallery({ placeId, token }: { placeId: string; token: string }) {
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [editingDesc, setEditingDesc] = useState<string | null>(null);
  const [descText, setDescText] = useState("");

  const { data: photos } = useQuery<MediaItem[]>({
    queryKey: ["photos", placeId],
    queryFn: () => api.get(`/v1/media?place_id=${placeId}`, token).then((r) => r.json()),
    enabled: !!token,
  });

  const uploadPhoto = useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("file", file);
      return fetch(`/api/v1/media/upload?place_id=${placeId}&media_type=photo`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: form,
      });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["photos", placeId] }),
  });

  const updatePhoto = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Record<string, unknown> }) =>
      api.patch(`/v1/media/${id}`, data, token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["photos", placeId] }),
  });

  const deletePhoto = useMutation({
    mutationFn: (id: string) => api.delete(`/v1/media/${id}`, token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["photos", placeId] }),
  });

  const allPhotos = photos ?? [];
  const current = lightboxIdx != null ? allPhotos[lightboxIdx] : null;

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[10px] tracking-[0.2em] text-neutral-600">PHOTOS ({allPhotos.length})</p>
        <button onClick={() => fileRef.current?.click()} disabled={uploadPhoto.isPending}
          className="text-[10px] tracking-wider text-neutral-700 hover:text-neutral-500 transition-colors">
          {uploadPhoto.isPending ? "UPLOADING..." : "+"}
        </button>
        <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => {
          const f = e.target.files?.[0]; if (f) uploadPhoto.mutate(f); e.target.value = "";
        }} />
      </div>

      {allPhotos.length > 0 ? (
        <div className="grid grid-cols-3 gap-2">
          {allPhotos.map((p, idx) => (
            <div key={p.id} className="group relative aspect-square overflow-hidden rounded-md border border-neutral-800">
              <img src={`/${p.file_key}`} alt={p.filename}
                className="h-full w-full object-cover cursor-pointer"
                onClick={() => { setLightboxIdx(idx); }} />
              {p.is_favorite && (
                <span className="absolute top-1.5 left-1.5 text-[10px] text-yellow-500">★</span>
              )}
              <div className="absolute bottom-0 left-0 right-0 flex justify-center gap-2 bg-gradient-to-t from-black/60 to-transparent p-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={(e) => { e.stopPropagation(); updatePhoto.mutate({ id: p.id, data: { is_favorite: !p.is_favorite } }); }}
                  className="text-[10px] text-white hover:text-yellow-400 transition-colors">
                  {p.is_favorite ? "★" : "☆"}
                </button>
                {p.description && (
                  <span className="text-[9px] text-white/70 truncate max-w-[60%]">{p.description}</span>
                )}
                <button onClick={() => { if (confirm("Delete photo?")) deletePhoto.mutate(p.id); }}
                  className="text-[9px] text-white/50 hover:text-red-400 transition-colors ml-auto">DEL</button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs text-neutral-800 py-2 italic">No photos yet</p>
      )}

      {current && (
        <div onClick={() => setLightboxIdx(null)}>
          <Lightbox
            src={`/${current.file_key}`}
            onClose={() => setLightboxIdx(null)}
            onPrev={() => setLightboxIdx((lightboxIdx! - 1 + allPhotos.length) % allPhotos.length)}
            onNext={() => setLightboxIdx((lightboxIdx! + 1) % allPhotos.length)}
            hasPrev={allPhotos.length > 1}
            hasNext={allPhotos.length > 1}
          />
          <div className="fixed bottom-0 left-0 right-0 z-50 flex items-center justify-center gap-4 bg-black/70 p-3"
            onClick={(e) => e.stopPropagation()}>
            <button onClick={() => updatePhoto.mutate({ id: current.id, data: { is_favorite: !current.is_favorite } })}
              className={`text-sm ${current.is_favorite ? "text-yellow-500" : "text-neutral-500"} hover:text-yellow-400 transition-colors`}>
              {current.is_favorite ? "★ FAVORITE" : "☆ FAVORITE"}
            </button>
            {editingDesc === current.id ? (
              <form onSubmit={(e) => { e.preventDefault(); updatePhoto.mutate({ id: current.id, data: { description: descText || null } }); setEditingDesc(null); }}
                className="flex gap-2">
                <input type="text" value={descText} onChange={(e) => setDescText(e.target.value)}
                  className="w-48 border-b border-neutral-700 bg-transparent px-1 pb-0.5 text-xs text-neutral-300 focus:border-neutral-500 focus:outline-none" autoFocus />
                <button type="submit" className="text-[10px] text-neutral-500 hover:text-white">SAVE</button>
                <button type="button" onClick={() => setEditingDesc(null)} className="text-[10px] text-neutral-700">X</button>
              </form>
            ) : (
              <button onClick={() => { setEditingDesc(current.id); setDescText(current.description ?? ""); }}
                className="text-xs text-neutral-500 hover:text-white transition-colors">
                {current.description || "+ DESCRIPTION"}
              </button>
            )}
            <span className="text-[10px] text-neutral-700">{lightboxIdx! + 1} / {allPhotos.length}</span>
          </div>
        </div>
      )}
    </div>
  );
}
