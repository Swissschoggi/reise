import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";

interface Expense {
  id: string;
  amount: number;
  currency: string;
  category: string | null;
  description: string | null;
  place_id: string;
  created_at: string;
}

const CATEGORIES = [
  "Accommodation", "Food", "Transport", "Activities",
  "Equipment", "Fuel", "Tolls", "Parking", "Other",
];

export default function ExpensesPage() {
  const { token } = useAuth();
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [amount, setAmount] = useState("");
  const [currency, setCurrency] = useState("CHF");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");

  const { data: expenses, isLoading } = useQuery<Expense[]>({
    queryKey: ["expenses"],
    queryFn: () => api.get("/v1/expenses", token).then((r) => r.json()),
    enabled: !!token,
  });

  const createExpense = useMutation({
    mutationFn: (body: { amount: number; currency: string; category: string; description: string; place_id: string }) =>
      api.post("/v1/expenses", body, token),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expenses"] });
      setShowForm(false);
      setAmount("");
      setDescription("");
    },
  });

  const total = expenses?.reduce((sum, e) => sum + Number(e.amount), 0) ?? 0;
  const byCategory = expenses?.reduce((acc, e) => {
    const cat = e.category ?? "Other";
    acc[cat] = (acc[cat] ?? 0) + Number(e.amount);
    return acc;
  }, {} as Record<string, number>);

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-xs tracking-widest text-neutral-600">LOADING...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8 overflow-y-auto p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-light tracking-widest text-neutral-100">EXPENSES</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="border border-neutral-700 px-4 py-2 text-xs tracking-widest text-neutral-400 hover:border-neutral-500 hover:text-white transition-colors"
        >
          {showForm ? "CANCEL" : "ADD"}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="border border-neutral-900 p-4">
          <p className="text-xs tracking-widest text-neutral-600">TOTAL</p>
          <p className="mt-1 text-2xl font-light text-neutral-100">
            {total.toFixed(2)} <span className="text-sm text-neutral-600">CHF</span>
          </p>
        </div>
        <div className="border border-neutral-900 p-4">
          <p className="text-xs tracking-widest text-neutral-600">ENTRIES</p>
          <p className="mt-1 text-2xl font-light text-neutral-100">{expenses?.length ?? 0}</p>
        </div>
      </div>

      {byCategory && Object.keys(byCategory).length > 0 && (
        <div className="space-y-2">
          <p className="text-xs tracking-widest text-neutral-600">BY CATEGORY</p>
          <div className="space-y-1">
            {Object.entries(byCategory)
              .sort(([, a], [, b]) => b - a)
              .map(([cat, amt]) => (
                <div key={cat} className="flex items-center justify-between border-b border-neutral-900 py-2">
                  <span className="text-sm text-neutral-400">{cat}</span>
                  <span className="text-sm text-neutral-300">{amt.toFixed(2)}</span>
                </div>
              ))}
          </div>
        </div>
      )}

      {showForm && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!amount || !category) return;
            createExpense.mutate({
              amount: parseFloat(amount),
              currency,
              category,
              description,
              place_id: "00000000-0000-0000-0000-000000000000",
            });
          }}
          className="space-y-4 border border-neutral-900 p-4"
        >
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs tracking-widest text-neutral-600 mb-1">AMOUNT</label>
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full border border-neutral-800 bg-neutral-900/50 px-3 py-2 text-sm text-neutral-100 placeholder-neutral-600 focus:border-neutral-600 focus:outline-none"
                required
              />
            </div>
            <div>
              <label className="block text-xs tracking-widest text-neutral-600 mb-1">CURRENCY</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full border border-neutral-800 bg-neutral-900/50 px-3 py-2 text-sm text-neutral-100 focus:border-neutral-600 focus:outline-none"
              >
                <option value="CHF">CHF</option>
                <option value="EUR">EUR</option>
                <option value="USD">USD</option>
                <option value="GBP">GBP</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs tracking-widest text-neutral-600 mb-1">CATEGORY</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full border border-neutral-800 bg-neutral-900/50 px-3 py-2 text-sm text-neutral-100 focus:border-neutral-600 focus:outline-none"
              required
            >
              <option value="">SELECT...</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs tracking-widest text-neutral-600 mb-1">NOTE</label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full border border-neutral-800 bg-neutral-900/50 px-3 py-2 text-sm text-neutral-100 placeholder-neutral-600 focus:border-neutral-600 focus:outline-none"
              placeholder="Optional"
            />
          </div>
          <button
            type="submit"
            disabled={createExpense.isPending}
            className="w-full border border-neutral-700 bg-neutral-800 py-3 text-xs tracking-widest text-neutral-300 hover:bg-neutral-700 hover:text-white transition-colors disabled:opacity-50"
          >
            {createExpense.isPending ? "SAVING..." : "SAVE"}
          </button>
        </form>
      )}

      <div className="space-y-1">
        {expenses?.map((expense) => (
          <div
            key={expense.id}
            className="flex items-center justify-between border-b border-neutral-900 px-2 py-3"
          >
            <div className="flex items-baseline gap-3">
              <span className="text-sm text-neutral-300">{expense.category ?? "Other"}</span>
              {expense.description && (
                <span className="text-xs text-neutral-600">{expense.description}</span>
              )}
            </div>
            <span className="text-sm text-neutral-100">
              {Number(expense.amount).toFixed(2)} <span className="text-xs text-neutral-600">{expense.currency}</span>
            </span>
          </div>
        ))}
        {expenses?.length === 0 && (
          <p className="py-12 text-center text-xs text-neutral-600">NO EXPENSES YET</p>
        )}
      </div>
    </div>
  );
}
