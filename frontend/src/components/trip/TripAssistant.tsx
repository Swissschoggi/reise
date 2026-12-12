import { useEffect, useRef, useState, type FormEvent } from "react";
import { api } from "@/lib/api";

interface Turn {
  role: "user" | "assistant";
  content: string;
}

interface Props {
  tripId: string;
  token: string | null;
}

export function TripAssistant({ tripId, token }: Props) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Turn[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function send(e: FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || loading) return;
    setError("");
    const next = [...messages, { role: "user" as const, content: text }];
    setMessages(next);
    setInput("");
    setLoading(true);
    try {
      const res = await api.postJson<{ reply: string }>("/v1/assistant/chat", {
        trip_id: tripId,
        messages: next,
      }, token);
      setMessages([...next, { role: "assistant", content: res.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI request failed");
      setMessages(next);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="text-[9px] tracking-wider text-neutral-700 hover:text-neutral-400 transition-colors"
      >
        ASK AI
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-4 sm:items-center" onClick={() => setOpen(false)}>
          <div
            className="flex h-[70vh] w-full max-w-lg flex-col overflow-hidden rounded-lg border border-neutral-800 bg-neutral-950"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-neutral-900 px-4 py-3">
              <div>
                <p className="text-[10px] tracking-[0.2em] text-neutral-500">REISE AI</p>
                <p className="text-[9px] text-neutral-700">Knows this trip's plan, bookings, costs and packing</p>
              </div>
              <button onClick={() => setOpen(false)} className="text-xs text-neutral-600 hover:text-neutral-300">×</button>
            </div>

            <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
              {messages.length === 0 && (
                <div className="space-y-2 text-[11px] text-neutral-600">
                  <p>Ask things like:</p>
                  {[
                    "What's missing from day 1?",
                    "Is my budget realistic for this trip?",
                    "Suggest a lighter packing list.",
                  ].map((q) => (
                    <button
                      key={q}
                      onClick={() => setInput(q)}
                      className="block text-left text-neutral-500 hover:text-neutral-300"
                    >
                      · {q}
                    </button>
                  ))}
                </div>
              )}
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <p
                    className={`max-w-[85%] whitespace-pre-wrap rounded px-3 py-2 text-xs leading-relaxed ${
                      m.role === "user"
                        ? "bg-neutral-800 text-neutral-200"
                        : "border border-neutral-800 text-neutral-400"
                    }`}
                  >
                    {m.content}
                  </p>
                </div>
              ))}
              {loading && <p className="text-[10px] text-neutral-700">Thinking...</p>}
              {error && <p className="text-[10px] text-red-600">{error}</p>}
            </div>

            <form onSubmit={send} className="flex items-center gap-2 border-t border-neutral-900 px-4 py-3">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about this trip..."
                autoFocus
                className="flex-1 border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-200 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none"
              />
              <button
                type="submit"
                disabled={loading || !input.trim()}
                className="border border-neutral-700 bg-neutral-800 px-3 py-1.5 text-[10px] tracking-wider text-neutral-400 hover:bg-neutral-700 hover:text-white disabled:opacity-40"
              >
                SEND
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
