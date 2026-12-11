import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";

interface Suggestion {
  display_name: string;
  lat: number;
  lng: number;
  country: string | null;
  region: string | null;
}

export function AddressAutocomplete({ onSelect, placeholder = "Search address...", className = "" }: {
  onSelect: (s: Suggestion) => void;
  placeholder?: string;
  className?: string;
}) {
  const { token } = useAuth();
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  function handleInput(value: string) {
    setQuery(value);
    if (timer.current) clearTimeout(timer.current);
    if (value.length < 3) {
      setSuggestions([]);
      setOpen(false);
      return;
    }
    timer.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.get(`/v1/geocode/search?q=${encodeURIComponent(value)}`, token);
        if (res.ok) {
          const data = await res.json();
          setSuggestions(data);
          setOpen(data.length > 0);
        }
      } catch {}
      setLoading(false);
    }, 400);
  }

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <input
        type="text"
        value={query}
        onChange={(e) => handleInput(e.target.value)}
        placeholder={placeholder}
        className="w-full border-b border-neutral-800 bg-transparent pb-2 text-sm text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none"
      />
      {loading && <p className="mt-1 text-[10px] text-neutral-700">Searching...</p>}
      {open && suggestions.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-60 overflow-y-auto rounded-lg border border-neutral-800 bg-neutral-950 shadow-xl">
          {suggestions.map((s, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                onSelect(s);
                setQuery((s.display_name ?? "").split(",")[0] ?? "");
                setOpen(false);
              }}
              className="w-full px-3 py-2 text-left text-xs text-neutral-400 hover:bg-neutral-800 hover:text-neutral-200 transition-colors border-b border-neutral-900 last:border-0"
            >
              <span className="block truncate">{s.display_name}</span>
              <span className="block text-[9px] text-neutral-700 mt-0.5">
                {[s.country, s.region].filter(Boolean).join(" · ")}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
