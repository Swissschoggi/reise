import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { TimelineItem } from "@/lib/types";

const TYPE_CONFIG: Record<string, { label: string; color: string; icon: string }> = {
  journal_entry: { label: "Journal", color: "text-emerald-600", icon: "{" },
  activity: { label: "Activity", color: "text-amber-600", icon: "\u25B3" },
  expense: { label: "Expense", color: "text-rose-600", icon: "$" },
  weather: { label: "Weather", color: "text-sky-600", icon: "\u2601" },
  wildlife: { label: "Wildlife", color: "text-violet-600", icon: "\u2726" },
};

function groupByDate(items: TimelineItem[]): Map<string, TimelineItem[]> {
  const groups = new Map<string, TimelineItem[]>();
  for (const item of items) {
    const key = item.date ?? "Unknown";
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(item);
  }
  return groups;
}

export default function TimelinePage() {
  const { token } = useAuth();

  const { data, isLoading } = useQuery<TimelineItem[]>({
    queryKey: ["timeline"],
    queryFn: () => api.get("/v1/timeline", token).then((r) => r.json()).then((d) => d.items),
    enabled: !!token,
  });

  if (isLoading) {
    return <div className="mx-auto max-w-4xl h-full overflow-y-auto p-8"><p className="text-xs text-neutral-700">Loading timeline...</p></div>;
  }

  const groups = groupByDate(data ?? []);
  const sortedDates = Array.from(groups.keys()).sort((a, b) => {
    if (a === "Unknown") return 1;
    if (b === "Unknown") return -1;
    return b.localeCompare(a);
  });

  return (
    <div className="mx-auto max-w-4xl h-full overflow-y-auto p-8">
      <h1 className="mb-8 text-lg font-light tracking-[0.15em] text-neutral-100">Timeline</h1>

      {sortedDates.length === 0 && (
        <p className="text-center text-xs text-neutral-700 py-12">No entries yet. Start by logging a place, a journal entry, or an activity.</p>
      )}

      <div className="relative space-y-10">
        {sortedDates.map((dateKey) => {
          const items = groups.get(dateKey)!;
          return (
            <div key={dateKey}>
              <div className="mb-4 flex items-center gap-3">
                <span className="text-xs font-light tracking-[0.2em] text-neutral-600">
                  {dateKey === "Unknown" ? "NO DATE" : new Date(dateKey + "T00:00:00").toLocaleDateString("de-CH", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
                </span>
                <div className="h-px flex-1 bg-neutral-900" />
              </div>
              <div className="space-y-3">
                {items.map((item, i) => {
                  const config = TYPE_CONFIG[item.type] ?? { label: item.type, color: "text-neutral-600", icon: "\u2022" };
                  return (
                    <Link
                      key={`${item.type}-${item.data.id ?? i}`}
                      to="/places/$placeId"
                      params={{ placeId: item.place_id }}
                      className="group flex items-start gap-4 rounded-lg border border-neutral-900 bg-neutral-950 p-4 hover:border-neutral-700 hover:bg-neutral-900 transition-all"
                    >
                      <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-neutral-800 bg-neutral-900 text-xs ${config.color}`}>
                        {config.icon}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-2">
                          <p className="truncate text-sm text-neutral-300 group-hover:text-white transition-colors">{item.title}</p>
                          <span className="shrink-0 text-[9px] tracking-wider text-neutral-700">{config.label}</span>
                        </div>
                        {item.subtitle && (
                          <p className="mt-0.5 truncate text-xs text-neutral-600">{item.subtitle}</p>
                        )}
                        <p className="mt-1 text-[10px] text-neutral-700">{item.place_name}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
