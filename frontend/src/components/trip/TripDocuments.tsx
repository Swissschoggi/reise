import { useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { TripDocument } from "@/lib/types";

const CATEGORIES = ["ticket", "booking", "insurance", "visa", "identity", "other"];

function sizeLabel(bytes: number | null): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

interface Props {
  tripId: string;
  token: string | null;
}

export function TripDocuments({ tripId, token }: Props) {
  const queryClient = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("ticket");
  const [day, setDay] = useState("");
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const queryKey = ["documents", tripId];
  const { data } = useQuery<TripDocument[]>({
    queryKey,
    queryFn: () => api.getJson(`/v1/documents?trip_id=${tripId}`, token),
    enabled: !!token,
  });
  const documents = Array.isArray(data) ? data : [];

  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/v1/documents/${id}`, token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  });

  async function upload(file: File) {
    setError("");
    setUploading(true);
    try {
      const form = new FormData();
      form.append("trip_id", tripId);
      form.append("file", file);
      form.append("category", category);
      if (title.trim()) form.append("title", title.trim());
      if (day) form.append("day", day);
      const res = await api.post("/v1/documents", form, token);
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: "Upload failed" }));
        throw new Error(err.detail);
      }
      setTitle("");
      setDay("");
      await queryClient.invalidateQueries({ queryKey });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  function handleFile(e: FormEvent<HTMLInputElement>) {
    const file = e.currentTarget.files?.[0];
    if (file) upload(file);
  }

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xs tracking-[0.2em] text-neutral-600">DOCUMENTS</h2>
        <p className="text-[10px] tracking-wider text-neutral-700">{documents.length} FILES</p>
      </div>

      <div className="mb-4 flex flex-wrap items-end gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title (optional)"
          className="min-w-32 flex-1 border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none"
        />
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="border border-neutral-800 bg-neutral-950 px-1.5 py-0.5 text-[10px] text-neutral-400 focus:border-neutral-600 focus:outline-none"
        >
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input
          type="date"
          value={day}
          onChange={(e) => setDay(e.target.value)}
          className="border-b border-neutral-800 bg-transparent pb-1 text-[10px] text-neutral-400 focus:border-neutral-600 focus:outline-none"
        />
        <button
          onClick={() => fileRef.current?.click()}
          disabled={uploading}
          className="border border-neutral-800 px-3 py-1 text-[10px] tracking-wider text-neutral-500 hover:border-neutral-600 hover:text-neutral-300 disabled:opacity-50"
        >
          {uploading ? "UPLOADING..." : "+ UPLOAD"}
        </button>
        <input ref={fileRef} type="file" className="hidden" onChange={handleFile} />
      </div>

      {error && <p className="mb-2 text-[10px] text-red-600">{error}</p>}

      {documents.length === 0 ? (
        <p className="text-xs text-neutral-800">No documents yet.</p>
      ) : (
        <div className="divide-y divide-neutral-900">
          {documents.map((doc) => (
            <div key={doc.id} className="group flex items-center gap-3 py-2">
              <span className="text-[9px] uppercase tracking-wider text-neutral-600">{doc.category}</span>
              <a
                href={`/${doc.file_key}`}
                target="_blank"
                rel="noreferrer"
                className="min-w-0 flex-1 truncate text-sm text-neutral-300 hover:text-white underline-offset-2 hover:underline"
              >
                {doc.title || doc.filename}
              </a>
              {doc.day && <span className="text-[10px] text-neutral-700">{new Date(`${doc.day}T00:00:00`).toLocaleDateString("de-CH")}</span>}
              <span className="text-[10px] text-neutral-800">{sizeLabel(doc.file_size)}</span>
              <button
                onClick={() => remove.mutate(doc.id)}
                className="text-[10px] text-neutral-800 opacity-0 transition-opacity hover:text-red-700 group-hover:opacity-100"
              >
                remove
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
