import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

export default function ImportPage() {
  const { token } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);

  const taucheImport = useMutation({
    mutationFn: async () => {
      const res = await api.post("/v1/import/tauche", {}, token, {});
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Import failed");
      }
      return res.json();
    },
    onSuccess: (data) => setResult(data),
  });

  const surmaiImport = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("No file");
      const form = new FormData();
      form.append("file", file);
      const res = await api.post("/v1/import/surmai", form, token, {});
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.detail || "Import failed");
      }
      return res.json();
    },
    onSuccess: (data) => setResult(data),
  });

  return (
    <div className="mx-auto max-w-2xl h-full overflow-y-auto p-8">
      <h1 className="text-xl font-thin tracking-[0.05em] text-neutral-100 mb-8">IMPORT</h1>

      <div className="mb-10">
        <h2 className="text-xs tracking-[0.2em] text-neutral-500 mb-4">SURMAI</h2>
        <p className="text-xs text-neutral-700 mb-4">Upload a Surmai export <code className="text-neutral-500 bg-neutral-900 px-1">trip.json</code> file to import a trip with all destinations, activities, and expenses.</p>

        <div className="space-y-3">
          <input
            type="file"
            accept=".json"
            onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            className="block w-full text-xs text-neutral-500 file:mr-3 file:border file:border-neutral-800 file:bg-neutral-900 file:px-3 file:py-1.5 file:text-xs file:text-neutral-400 file:hover:bg-neutral-800 transition-colors"
          />
          <button
            onClick={() => surmaiImport.mutate()}
            disabled={surmaiImport.isPending || !file}
            className="border border-neutral-700 bg-neutral-800 px-6 py-2 text-xs tracking-[0.2em] text-neutral-400 hover:bg-neutral-700 hover:text-white transition-all disabled:opacity-50"
          >
            {surmaiImport.isPending ? "IMPORTING..." : "IMPORT"}
          </button>
        </div>

        {surmaiImport.isError && (
          <p className="mt-3 text-[10px] text-red-600">Error: {(surmaiImport.error as Error).message}</p>
        )}

        {result && (
          <div className="mt-4 border border-neutral-800 p-4 space-y-1">
            <p className="text-[10px] tracking-[0.2em] text-neutral-600 mb-2">IMPORTED</p>
            {Object.entries(result.imported as Record<string, string[]>).map(([key, vals]) =>
              Array.isArray(vals) && vals.length > 0 ? (
                <p key={key} className="text-xs text-neutral-400">{key}: <span className="text-neutral-600">{vals.length}</span></p>
              ) : null
            )}
          </div>
        )}
      </div>

      <div>
        <h2 className="text-xs tracking-[0.2em] text-neutral-500 mb-4">IMMICH</h2>
        <p className="text-xs text-neutral-700">Import photos from Immich by going to a place detail page and clicking "Import from Immich" in the Photos section.</p>
      </div>

      <div className="mt-10">
        <h2 className="text-xs tracking-[0.2em] text-neutral-500 mb-4">TAUCHE (DIVE LOG)</h2>
        <p className="text-xs text-neutral-700 mb-4">Import all dives from tauche.gaechter.me. Each dive creates a dive activity with full metadata (depth, duration, buddy, center, conditions). Missing places are auto-created.</p>

        <button
          onClick={() => taucheImport.mutate()}
          disabled={taucheImport.isPending}
          className="border border-neutral-700 bg-neutral-800 px-6 py-2 text-xs tracking-[0.2em] text-neutral-400 hover:bg-neutral-700 hover:text-white transition-all disabled:opacity-50"
        >
          {taucheImport.isPending ? "IMPORTING..." : "IMPORT DIVES"}
        </button>

        {taucheImport.isError && (
          <p className="mt-3 text-[10px] text-red-600">Error: {(taucheImport.error as Error).message}</p>
        )}

        {taucheImport.data && (
          <div className="mt-4 border border-neutral-800 p-4 space-y-1">
            <p className="text-[10px] tracking-[0.2em] text-neutral-600 mb-2">IMPORTED</p>
            <p className="text-xs text-neutral-400">dives: <span className="text-neutral-600">{taucheImport.data.imported}</span></p>
            <p className="text-xs text-neutral-400">places: <span className="text-neutral-600">{taucheImport.data.places?.length ?? 0}</span></p>
          </div>
        )}
      </div>
    </div>
  );
}
