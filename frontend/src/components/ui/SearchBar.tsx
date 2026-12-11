import { useState, useRef, useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { SearchResult } from "@/lib/types";

export function SearchBar() {
  const { token } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!query || query.length < 2) {
      setResults([]);
      setOpen(false);
      return;
    }
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await api.get(`/v1/search?q=${encodeURIComponent(query)}&limit=8`, token);
        if (res.ok) {
          const data = await res.json();
          setResults(data.results ?? []);
          setOpen(true);
        }
      } catch {}
      setLoading(false);
    }, 300);
    return () => clearTimeout(timer);
  }, [query, token]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  function select(r: SearchResult) {
    setOpen(false);
    setQuery("");
    navigate({ to: r.url });
  }

  const typeColor: Record<string, string> = {
    place: "text-emerald-600",
    journal: "text-amber-600",
    activity: "text-sky-600",
    expense: "text-rose-600",
  };

  return (
    <div ref={containerRef} className="relative">
      <input
        ref={inputRef}
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onFocus={() => results.length > 0 && setOpen(true)}
        placeholder="SEARCH"
        className="w-28 border-b border-neutral-800 bg-transparent pb-0.5 text-[11px] tracking-widest text-neutral-400 placeholder-neutral-700 focus:w-48 focus:border-neutral-600 focus:outline-none transition-all"
      />
      {loading && <span className="absolute right-1 top-0 text-[9px] text-neutral-700">...</span>}
      {open && results.length > 0 && (
        <div className="absolute right-0 top-7 w-72 rounded border border-neutral-800 bg-neutral-950 shadow-xl z-50 max-h-80 overflow-y-auto">
          {results.map((r) => (
            <button
              key={`${r.type}-${r.id}`}
              onClick={() => select(r)}
              className="flex w-full items-start gap-3 border-b border-neutral-900 px-4 py-2.5 text-left hover:bg-neutral-900 transition-colors"
            >
              <span className={`mt-0.5 text-[10px] font-bold tracking-wider uppercase ${typeColor[r.type] ?? "text-neutral-600"}`}>
                {r.type[0]}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-neutral-300 truncate">{r.title}</p>
                {r.subtitle && <p className="text-[10px] text-neutral-600 truncate">{r.subtitle}</p>}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
