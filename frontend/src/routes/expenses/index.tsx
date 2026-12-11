import { useState, type FormEvent } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import type { ExpenseRead, PlaceSummary, TripSummary } from "@/lib/types";

function groupBy<T>(items: T[], key: (item: T) => string): Record<string, T[]> {
  const groups: Record<string, T[]> = {};
  for (const item of items) {
    const k = key(item);
    if (!groups[k]) groups[k] = [];
    groups[k].push(item);
  }
  return groups;
}

export default function ExpensesPage() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("CHF");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [placeId, setPlaceId] = useState("");
  const [tripId, setTripId] = useState("");

  const { data: expenses } = useQuery<ExpenseRead[]>({
    queryKey: ["expenses"],
    queryFn: () => api.get("/v1/expenses", token).then((r) => r.json()),
    enabled: !!token,
  });

  const { data: places } = useQuery<PlaceSummary[]>({
    queryKey: ["places"],
    queryFn: () => api.get("/v1/places", token).then((r) => r.json()),
    enabled: !!token,
  });

  const { data: trips } = useQuery<TripSummary[]>({
    queryKey: ["trips"],
    queryFn: () => api.get("/v1/trips", token).then((r) => r.json()),
    enabled: !!token,
  });

  const createExpense = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.post("/v1/expenses", body, token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      setShowCreate(false);
      setAmount(""); setCurrency("CHF"); setCategory(""); setDescription(""); setPlaceId(""); setTripId("");
    },
  });

  const deleteExpense = useMutation({
    mutationFn: (id: string) => api.delete(`/v1/expenses/${id}`, token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["expenses"] }),
  });

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!amount || !placeId) return;
    createExpense.mutate({
      amount: parseFloat(amount),
      currency,
      category: category || undefined,
      description: description || undefined,
      place_id: placeId,
      trip_id: tripId || undefined,
    });
  }

  const total = expenses?.reduce((sum, e) => sum + e.amount, 0) ?? 0;
  const byCategory = expenses ? groupBy(expenses, (e) => e.category ?? "Other") : {};
  const maxCat = Math.max(...Object.values(byCategory).map((items) => items.reduce((s, e) => s + e.amount, 0)), 1);

  return (
    <div className="mx-auto max-w-4xl h-full overflow-y-auto p-8">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-lg font-light tracking-[0.15em] text-neutral-100">Expenses</h1>
        <button
          onClick={() => setShowCreate(!showCreate)}
          className="border border-neutral-800 px-4 py-2 text-[10px] tracking-[0.15em] text-neutral-500 hover:border-neutral-600 hover:text-neutral-300 transition-all"
        >
          {showCreate ? "CANCEL" : "+ NEW"}
        </button>
      </div>

      <div className="mb-8 border border-neutral-800 p-6">
        <p className="text-[10px] tracking-[0.2em] text-neutral-700 mb-4">BY CATEGORY</p>
        <p className="text-3xl font-thin text-neutral-100 mb-6">{total.toFixed(2)} <span className="text-xs text-neutral-600">CHF</span></p>
        <div className="space-y-2">
          {Object.entries(byCategory)
            .sort(([, a], [, b]) => b.reduce((s, e) => s + e.amount, 0) - a.reduce((s, e) => s + e.amount, 0))
            .map(([cat, items]) => {
              const catTotal = items.reduce((s, e) => s + e.amount, 0);
              const pct = (catTotal / maxCat) * 100;
              return (
                <div key={cat} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-neutral-400">{cat}</span>
                    <span className="text-neutral-600">{catTotal.toFixed(2)} CHF</span>
                  </div>
                  <div className="h-1 bg-neutral-900">
                    <div className="h-full bg-neutral-600 transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
        </div>
      </div>

      {showCreate && (
        <form onSubmit={handleSubmit} className="mb-8 border border-neutral-800 p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">AMOUNT</p>
              <input type="number" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)}
                className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" required />
            </div>
            <div>
              <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">CURRENCY</p>
              <input type="text" value={currency} onChange={(e) => setCurrency(e.target.value)}
                className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
            </div>
            <div>
              <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">CATEGORY</p>
              <input type="text" value={category} onChange={(e) => setCategory(e.target.value)}
                className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none"
                placeholder="Food, Transport, etc." />
            </div>
            <div>
              <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">PLACE</p>
              <select value={placeId} onChange={(e) => setPlaceId(e.target.value)}
                className="w-full border-b border-neutral-800 bg-neutral-950 px-0 pb-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none" required>
                <option value="" className="text-neutral-700">Select place</option>
                {places?.map((p) => (
                  <option key={p.id} value={p.id} className="text-neutral-300">{p.name}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">DESCRIPTION</p>
              <input type="text" value={description} onChange={(e) => setDescription(e.target.value)}
                className="w-full border-b border-neutral-800 bg-transparent px-0 pb-2 text-sm text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none" />
            </div>
            <div>
              <p className="mb-1 text-[10px] tracking-[0.2em] text-neutral-700">TRIP</p>
              <select value={tripId} onChange={(e) => setTripId(e.target.value)}
                className="w-full border-b border-neutral-800 bg-neutral-950 px-0 pb-2 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none">
                <option value="" className="text-neutral-700">—</option>
                {trips?.map((t) => (
                  <option key={t.id} value={t.id} className="text-neutral-300">{t.title}</option>
                ))}
              </select>
            </div>
          </div>
          <button type="submit" disabled={createExpense.isPending}
            className="w-full border border-neutral-700 bg-neutral-800 py-3 text-xs tracking-[0.2em] text-neutral-400 hover:bg-neutral-700 hover:text-white transition-all disabled:opacity-50">
            {createExpense.isPending ? "SAVING..." : "SAVE EXPENSE"}
          </button>
        </form>
      )}

      <div className="space-y-2">
        {expenses?.length === 0 && (
          <p className="text-center text-xs text-neutral-700 py-12">No expenses yet</p>
        )}
        {expenses?.map((expense) => {
          const place = places?.find((p) => p.id === expense.place_id);
          return (
            <div key={expense.id} className="flex items-center justify-between border-b border-neutral-900 py-3 group">
              <div className="flex items-center gap-4">
                <p className="w-16 text-right text-sm text-neutral-100 font-mono">{expense.amount.toFixed(2)}</p>
                <span className="text-[10px] text-neutral-600 w-8">{expense.currency}</span>
                <div>
                  <p className="text-xs text-neutral-400">{expense.category ?? "—"}</p>
                  {expense.description && <p className="text-[10px] text-neutral-700">{expense.description}</p>}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-[10px] text-neutral-700">{place?.name ?? "—"}</p>
                  {expense.created_at && (
                    <p className="text-[9px] text-neutral-800">{new Date(expense.created_at).toLocaleDateString("de-CH")}</p>
                  )}
                </div>
                <button
                  onClick={() => { if (confirm("Delete this expense?")) deleteExpense.mutate(expense.id); }}
                  className="opacity-0 group-hover:opacity-100 text-[9px] tracking-wider text-neutral-700 hover:text-red-800 transition-all"
                >
                  ×
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
