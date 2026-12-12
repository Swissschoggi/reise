import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { AtlasStats } from "@/lib/types";

function year(iso: string | null): string {
  return iso ? new Date(`${iso}T00:00:00`).getFullYear().toString() : "—";
}

function spendLabel(spend: { currency: string; amount: number }[]): string {
  if (spend.length === 0) return "—";
  return spend.map((s) => `${s.amount.toFixed(0)} ${s.currency}`).join(" · ");
}

export default function AtlasPage() {
  const { token } = useAuth();

  const { data } = useQuery<AtlasStats>({
    queryKey: ["atlas"],
    queryFn: () => api.getJson("/v1/atlas", token),
    enabled: !!token,
  });

  const totals = data?.totals;
  const countries = useMemo(() => data?.countries ?? [], [data]);
  const maxDays = useMemo(() => Math.max(...countries.map((c) => c.days), 1), [countries]);

  return (
    <div className="mx-auto max-w-4xl h-full overflow-y-auto p-8">
      <div className="mb-10">
        <h1 className="text-2xl font-thin tracking-[0.05em] text-neutral-100">Atlas</h1>
        <p className="mt-1 text-[10px] tracking-[0.2em] text-neutral-700">TRAVEL STATS</p>
      </div>

      <div className="mb-10 grid grid-cols-2 gap-6 sm:grid-cols-4">
        <Stat label="COUNTRIES" value={totals?.countries ?? "—"} />
        <Stat label="TRIPS" value={totals?.trips ?? "—"} />
        <Stat label="DAYS" value={totals?.days ?? "—"} />
        <Stat label="UPCOMING" value={totals?.upcoming ?? "—"} />
      </div>

      {totals && totals.spend.length > 0 && (
        <p className="mb-10 text-xs text-neutral-500">
          Total spend <span className="text-neutral-300">{spendLabel(totals.spend)}</span>
        </p>
      )}

      <section>
        <h2 className="mb-4 text-xs tracking-[0.2em] text-neutral-600">COUNTRIES VISITED</h2>

        {countries.length === 0 ? (
          <p className="text-xs text-neutral-800">No trips with a country yet.</p>
        ) : (
          <div className="space-y-4">
            {countries.map((country) => (
              <div key={country.country} className="border-b border-neutral-900 pb-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="text-sm text-neutral-200">{country.country}</p>
                  <p className="text-[10px] text-neutral-600">
                    {country.trips} {country.trips === 1 ? "trip" : "trips"} · {country.days} d · {spendLabel(country.spend)}
                  </p>
                </div>
                <div className="mt-2 h-1 bg-neutral-900">
                  <div
                    className="h-full bg-neutral-600"
                    style={{ width: `${Math.max(4, (country.days / maxDays) * 100)}%` }}
                  />
                </div>
                <p className="mt-1 text-[10px] text-neutral-700">
                  {year(country.first_date)}{country.last_date && year(country.last_date) !== year(country.first_date) ? ` – ${year(country.last_date)}` : ""}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div>
      <p className="text-3xl font-thin text-neutral-100">{value}</p>
      <p className="mt-1 text-[10px] tracking-[0.2em] text-neutral-700">{label}</p>
    </div>
  );
}
