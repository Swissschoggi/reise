import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { CostSummary, ExpenseRead, TripParticipant } from "@/lib/types";

function equalShares(total: number, ids: string[]): { participant_id: string; amount: number }[] {
  const cents = Math.round(total * 100);
  const base = Math.floor(cents / ids.length);
  let remainder = cents - base * ids.length;
  return ids.map((id) => {
    const amount = base + (remainder > 0 ? 1 : 0);
    if (remainder > 0) remainder -= 1;
    return { participant_id: id, amount: amount / 100 };
  });
}

function money(value: number, currency: string): string {
  return `${value.toFixed(2)} ${currency}`;
}

interface Props {
  tripId: string;
  placeId: string | null;
  currency: string;
  token: string | null;
}

export function TripCosts({ tripId, placeId, currency, token }: Props) {
  const queryClient = useQueryClient();
  const [name, setName] = useState("");
  const [showAdd, setShowAdd] = useState(false);

  const participantsKey = ["participants", tripId];
  const expensesKey = ["expenses", tripId];
  const summaryKey = ["cost-summary", tripId];

  const { data: participantData } = useQuery<TripParticipant[]>({
    queryKey: participantsKey,
    queryFn: () => api.getJson(`/v1/costs/participants?trip_id=${tripId}`, token),
    enabled: !!token,
  });
  const participants = useMemo(
    () => (Array.isArray(participantData) ? participantData : []),
    [participantData],
  );

  const { data: expenseData } = useQuery<ExpenseRead[]>({
    queryKey: expensesKey,
    queryFn: () => api.getJson(`/v1/expenses?trip_id=${tripId}`, token),
    enabled: !!token,
  });
  const expenses = useMemo(() => (Array.isArray(expenseData) ? expenseData : []), [expenseData]);

  const { data: summary } = useQuery<CostSummary>({
    queryKey: summaryKey,
    queryFn: () => api.getJson(`/v1/costs/summary?trip_id=${tripId}`, token),
    enabled: !!token,
  });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: participantsKey });
    queryClient.invalidateQueries({ queryKey: expensesKey });
    queryClient.invalidateQueries({ queryKey: summaryKey });
    queryClient.invalidateQueries({ queryKey: ["expenses"] });
  };

  const addParticipant = useMutation({
    mutationFn: () => api.postJson("/v1/costs/participants", { trip_id: tripId, name }, token),
    onSuccess: () => { setName(""); invalidate(); },
  });

  const removeParticipant = useMutation({
    mutationFn: (id: string) => api.delete(`/v1/costs/participants/${id}`, token),
    onSuccess: invalidate,
  });

  const deleteExpense = useMutation({
    mutationFn: (id: string) => api.delete(`/v1/expenses/${id}`, token),
    onSuccess: invalidate,
  });

  const nameOf = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of participants) map.set(p.id, p.name);
    return map;
  }, [participants]);

  function exportCsv() {
    const rows = [["date", "description", "category", "amount", "currency", "paid_by", "shares"]];
    for (const e of expenses) {
      const payers = (e.payments ?? []).map((p) => `${nameOf.get(p.participant_id) ?? "?"}:${p.amount}`).join(" | ");
      const shares = (e.shares ?? []).map((s) => `${nameOf.get(s.participant_id) ?? "?"}:${s.amount}`).join(" | ");
      rows.push([
        e.date ?? "",
        e.description ?? "",
        e.category ?? "",
        e.amount.toFixed(2),
        e.currency,
        payers || e.paid_by || "",
        shares,
      ]);
    }
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `costs-${tripId.slice(0, 8)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section>
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xs tracking-[0.2em] text-neutral-600">COSTS &amp; SPLIT</h2>
        <button
          onClick={exportCsv}
          disabled={expenses.length === 0}
          className="text-[10px] tracking-wider text-neutral-700 hover:text-neutral-400 disabled:opacity-40"
        >
          EXPORT CSV
        </button>
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {participants.map((p) => (
          <span key={p.id} className="group flex items-center gap-1.5 border border-neutral-800 px-2.5 py-1 text-[11px] text-neutral-400">
            {p.name}
            <button
              onClick={() => removeParticipant.mutate(p.id)}
              className="text-neutral-700 opacity-0 transition-opacity hover:text-red-700 group-hover:opacity-100"
              title="Remove participant"
            >
              ×
            </button>
          </span>
        ))}
        <form
          onSubmit={(e) => { e.preventDefault(); if (name.trim()) addParticipant.mutate(); }}
          className="flex items-center gap-1"
        >
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="+ person"
            className="w-24 border-b border-neutral-800 bg-transparent pb-0.5 text-[11px] text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none"
          />
        </form>
      </div>

      {summary && summary.participants.length > 0 && (
        <div className="mb-4 border border-neutral-800 p-4">
          <div className="mb-3 flex items-baseline justify-between">
            <p className="text-[10px] tracking-[0.2em] text-neutral-700">BALANCES</p>
            <p className="text-sm font-thin text-neutral-200">
              {money(summary.total, summary.currency)} <span className="text-[10px] text-neutral-600">total</span>
            </p>
          </div>
          <div className="space-y-1">
            {summary.participants.map((p) => (
              <div key={p.participant_id} className="flex items-center justify-between text-[11px]">
                <span className="text-neutral-400">{p.name}</span>
                <span className="flex gap-4 text-neutral-600">
                  <span>paid {p.paid.toFixed(2)}</span>
                  <span>owed {p.owed.toFixed(2)}</span>
                  <span className={p.balance > 0.004 ? "text-emerald-600" : p.balance < -0.004 ? "text-rose-600" : "text-neutral-600"}>
                    {p.balance >= 0 ? "+" : ""}{p.balance.toFixed(2)}
                  </span>
                </span>
              </div>
            ))}
          </div>
          {summary.settlements.length > 0 && (
            <div className="mt-4 border-t border-neutral-900 pt-3">
              <p className="mb-2 text-[10px] tracking-[0.2em] text-neutral-700">SETTLE UP</p>
              <div className="space-y-1">
                {summary.settlements.map((s, i) => (
                  <p key={i} className="text-[11px] text-neutral-500">
                    <span className="text-neutral-300">{s.from_name}</span> pays <span className="text-neutral-300">{s.to_name}</span>{" "}
                    <span className="text-neutral-400">{money(s.amount, summary.currency)}</span>
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mb-4">
        <button
          onClick={() => setShowAdd(!showAdd)}
          disabled={participants.length === 0}
          className="border border-neutral-800 px-4 py-2 text-[10px] tracking-[0.2em] text-neutral-500 hover:border-neutral-600 hover:text-neutral-300 transition-all disabled:opacity-40"
        >
          {showAdd ? "CANCEL" : "+ ADD SPLIT EXPENSE"}
        </button>
        {participants.length === 0 && (
          <p className="mt-2 text-[10px] text-neutral-700">Add at least one person to start splitting costs.</p>
        )}
      </div>

      {showAdd && participants.length > 0 && (
        <AddExpenseForm
          tripId={tripId}
          placeId={placeId}
          currency={currency}
          participants={participants}
          token={token}
          onDone={() => { setShowAdd(false); invalidate(); }}
        />
      )}

      {expenses.length > 0 && (
        <div className="space-y-2">
          {expenses.map((e) => {
            const payers = (e.payments ?? []).map((p) => nameOf.get(p.participant_id) ?? "?").join(", ");
            const split = (e.shares ?? []).length;
            return (
              <div key={e.id} className="group flex items-center gap-3 border-l-2 border-neutral-800 pl-4 py-1">
                <p className="w-16 text-right text-xs font-mono text-neutral-200">{e.amount.toFixed(2)}</p>
                <p className="text-[10px] text-neutral-600">{e.currency}</p>
                <p className="min-w-0 flex-1 truncate text-xs text-neutral-400">{e.description || e.category || "Expense"}</p>
                <p className="text-[10px] text-neutral-700">
                  {payers ? `paid by ${payers}` : e.paid_by ? `paid by ${e.paid_by}` : "unsplit"}
                  {split > 0 ? ` · ${split} shares` : ""}
                </p>
                <button
                  onClick={() => deleteExpense.mutate(e.id)}
                  className="text-[10px] text-neutral-800 opacity-0 transition-opacity hover:text-red-700 group-hover:opacity-100"
                >
                  remove
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

interface FormProps {
  tripId: string;
  placeId: string | null;
  currency: string;
  participants: TripParticipant[];
  token: string | null;
  onDone: () => void;
}

function AddExpenseForm({ tripId, placeId, currency, participants, token, onDone }: FormProps) {
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [date, setDate] = useState("");
  const [payerId, setPayerId] = useState(participants[0]?.id ?? "");
  const [mode, setMode] = useState<"equal" | "custom">("equal");
  const [custom, setCustom] = useState<Record<string, string>>({});
  const [error, setError] = useState("");

  const total = parseFloat(amount) || 0;

  const preview = useMemo(() => {
    if (mode === "equal" && total > 0) return equalShares(total, participants.map((p) => p.id));
    return participants
      .map((p) => ({ participant_id: p.id, amount: parseFloat(custom[p.id] ?? "") || 0 }))
      .filter((s) => s.amount > 0);
  }, [mode, total, participants, custom]);

  const create = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.postJson("/v1/expenses", body, token),
    onSuccess: () => onDone(),
  });

  function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    if (!total || total <= 0) { setError("Enter an amount."); return; }
    if (!payerId) { setError("Choose who paid."); return; }
    const shares = mode === "equal" ? equalShares(total, participants.map((p) => p.id)) : preview;
    if (shares.length === 0) { setError("Add at least one share."); return; }
    const sum = shares.reduce((s, x) => s + x.amount, 0);
    if (Math.abs(sum - total) > 0.011) { setError(`Shares add up to ${sum.toFixed(2)}, not ${total.toFixed(2)}.`); return; }

    create.mutate({
      amount: total,
      currency,
      description: description || null,
      category: category || null,
      date: date || null,
      place_id: placeId,
      trip_id: tripId,
      shares,
      payments: [{ participant_id: payerId, amount: total }],
    });
  }

  return (
    <form onSubmit={submit} className="mb-4 space-y-3 border border-neutral-800 p-4">
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-[10px] tracking-[0.2em] text-neutral-700">AMOUNT</span>
          <input
            type="number" step="0.01" min="0" value={amount} onChange={(e) => setAmount(e.target.value)}
            className="w-full border-b border-neutral-800 bg-transparent pb-1 text-sm text-neutral-200 focus:border-neutral-600 focus:outline-none" required
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[10px] tracking-[0.2em] text-neutral-700">DATE</span>
          <input
            type="date" value={date} onChange={(e) => setDate(e.target.value)}
            className="w-full border-b border-neutral-800 bg-transparent pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none"
          />
        </label>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-[10px] tracking-[0.2em] text-neutral-700">DESCRIPTION</span>
          <input
            value={description} onChange={(e) => setDescription(e.target.value)}
            className="w-full border-b border-neutral-800 bg-transparent pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[10px] tracking-[0.2em] text-neutral-700">CATEGORY</span>
          <input
            value={category} onChange={(e) => setCategory(e.target.value)}
            className="w-full border-b border-neutral-800 bg-transparent pb-1 text-sm text-neutral-300 focus:border-neutral-600 focus:outline-none"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="block">
          <span className="mb-1 block text-[10px] tracking-[0.2em] text-neutral-700">PAID BY</span>
          <select
            value={payerId} onChange={(e) => setPayerId(e.target.value)}
            className="w-full border border-neutral-800 bg-neutral-950 px-2 py-1 text-xs text-neutral-300 focus:border-neutral-600 focus:outline-none"
          >
            {participants.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-[10px] tracking-[0.2em] text-neutral-700">SPLIT</span>
          <select
            value={mode} onChange={(e) => setMode(e.target.value as "equal" | "custom")}
            className="w-full border border-neutral-800 bg-neutral-950 px-2 py-1 text-xs text-neutral-300 focus:border-neutral-600 focus:outline-none"
          >
            <option value="equal">equally</option>
            <option value="custom">custom</option>
          </select>
        </label>
      </div>

      {mode === "custom" ? (
        <div className="grid grid-cols-2 gap-2">
          {participants.map((p) => (
            <label key={p.id} className="flex items-center gap-2">
              <span className="w-20 truncate text-[11px] text-neutral-500">{p.name}</span>
              <input
                type="number" step="0.01" min="0" placeholder="0.00"
                value={custom[p.id] ?? ""}
                onChange={(e) => setCustom({ ...custom, [p.id]: e.target.value })}
                className="w-full border-b border-neutral-800 bg-transparent pb-0.5 text-xs text-neutral-300 focus:border-neutral-600 focus:outline-none"
              />
            </label>
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-neutral-600">
          {preview.map((s) => (
            <span key={s.participant_id}>
              {participants.find((p) => p.id === s.participant_id)?.name}: {s.amount.toFixed(2)}
            </span>
          ))}
        </div>
      )}

      {error && <p className="text-[10px] text-red-600">{error}</p>}

      <div className="flex gap-2 pt-1">
        <button
          type="submit" disabled={create.isPending}
          className="border border-neutral-700 bg-neutral-800 px-4 py-1.5 text-[10px] tracking-[0.2em] text-neutral-400 hover:bg-neutral-700 hover:text-white transition-all disabled:opacity-50"
        >
          {create.isPending ? "SAVING..." : "SAVE EXPENSE"}
        </button>
        <button type="button" onClick={onDone} className="text-[10px] tracking-wider text-neutral-700 hover:text-neutral-500">
          CANCEL
        </button>
      </div>
    </form>
  );
}
