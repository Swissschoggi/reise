import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

interface JournalEntry {
  id: string;
  title: string;
  content: string;
  date: string | null;
  place_id: string;
  created_at: string;
}

export default function JournalPage() {
  const { token } = useAuth();
  const { data: entries, isLoading } = useQuery<JournalEntry[]>({
    queryKey: ["journal"],
    queryFn: () => api.get("/v1/journal", token).then((r) => r.json()),
    enabled: !!token,
  });

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-xs tracking-widest text-neutral-600">LOADING...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8 p-6">
      <h1 className="text-xl font-light tracking-widest text-neutral-100">JOURNAL</h1>
      {entries?.map((entry) => (
        <article key={entry.id} className="border-b border-neutral-900 pb-8">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-light tracking-wider text-neutral-200">{entry.title}</h2>
            {entry.date && (
              <time className="text-xs text-neutral-600">
                {new Date(entry.date).toLocaleDateString("de-CH", { day: "numeric", month: "short", year: "numeric" })}
              </time>
            )}
          </div>
          <p className="mt-3 text-sm leading-relaxed text-neutral-500 whitespace-pre-line">{entry.content}</p>
        </article>
      ))}
      {entries?.length === 0 && (
        <p className="py-12 text-center text-xs text-neutral-600">NO ENTRIES YET</p>
      )}
    </div>
  );
}
