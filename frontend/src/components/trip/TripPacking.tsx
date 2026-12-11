import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { PackingItem, TripTodo } from "@/lib/types";

const CATEGORIES = ["Clothing", "Gear", "Documents", "Toiletries", "Electronics", "General"];

interface Props {
  tripId: string;
  token: string | null;
}

export function TripPacking({ tripId, token }: Props) {
  const queryClient = useQueryClient();
  const packingKey = ["packing", tripId];
  const todoKey = ["todos", tripId];

  const { data: packingData } = useQuery<PackingItem[]>({
    queryKey: packingKey,
    queryFn: () => api.getJson(`/v1/packing?trip_id=${tripId}`, token),
    enabled: !!token,
  });
  const { data: todoData } = useQuery<TripTodo[]>({
    queryKey: todoKey,
    queryFn: () => api.getJson(`/v1/todos?trip_id=${tripId}`, token),
    enabled: !!token,
  });

  const packing = useMemo(() => (Array.isArray(packingData) ? packingData : []), [packingData]);
  const todos = useMemo(() => (Array.isArray(todoData) ? todoData : []), [todoData]);

  const createPacking = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.postJson("/v1/packing", body, token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: packingKey }),
  });
  const togglePacking = useMutation({
    mutationFn: ({ id, is_packed }: { id: string; is_packed: boolean }) =>
      api.patchJson(`/v1/packing/${id}`, { is_packed }, token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: packingKey }),
  });
  const deletePacking = useMutation({
    mutationFn: (id: string) => api.delete(`/v1/packing/${id}`, token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: packingKey }),
  });

  const createTodo = useMutation({
    mutationFn: (body: Record<string, unknown>) => api.postJson("/v1/todos", body, token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: todoKey }),
  });
  const toggleTodo = useMutation({
    mutationFn: ({ id, is_done }: { id: string; is_done: boolean }) =>
      api.patchJson(`/v1/todos/${id}`, { is_done }, token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: todoKey }),
  });
  const deleteTodo = useMutation({
    mutationFn: (id: string) => api.delete(`/v1/todos/${id}`, token),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: todoKey }),
  });

  const packedCount = packing.filter((p) => p.is_packed).length;
  const doneCount = todos.filter((t) => t.is_done).length;

  const byCategory = useMemo(() => {
    const map = new Map<string, PackingItem[]>();
    for (const item of packing) {
      if (!map.has(item.category)) map.set(item.category, []);
      map.get(item.category)!.push(item);
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [packing]);

  return (
    <section>
      <h2 className="mb-4 text-xs tracking-[0.2em] text-neutral-600">PACKING &amp; TO-DOS</h2>

      <div className="space-y-6">
        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[10px] tracking-[0.2em] text-neutral-700">
              PACKING <span className="text-neutral-800">{packedCount}/{packing.length}</span>
            </p>
          </div>
          <PackingForm
            pending={createPacking.isPending}
            categories={[...new Set([...CATEGORIES, ...packing.map((p) => p.category)])]}
            onSubmit={(body) => createPacking.mutate({ ...body, trip_id: tripId })}
          />

          {packing.length === 0 ? (
            <p className="mt-2 text-[10px] text-neutral-800">Nothing on the list yet.</p>
          ) : (
            <div className="mt-3 space-y-4">
              {byCategory.map(([category, items]) => (
                <div key={category}>
                  <p className="mb-1 text-[9px] uppercase tracking-[0.2em] text-neutral-700">{category}</p>
                  <div className="divide-y divide-neutral-900">
                    {items.map((item) => (
                      <div key={item.id} className="group flex items-center gap-3 py-1.5">
                        <button
                          onClick={() => togglePacking.mutate({ id: item.id, is_packed: !item.is_packed })}
                          className={`flex h-4 w-4 shrink-0 items-center justify-center border text-[9px] transition-colors ${
                            item.is_packed
                              ? "border-emerald-800 bg-emerald-900/40 text-emerald-500"
                              : "border-neutral-700 text-transparent hover:border-neutral-500"
                          }`}
                        >
                          ✓
                        </button>
                        <p className={`min-w-0 flex-1 truncate text-sm ${item.is_packed ? "text-neutral-700 line-through" : "text-neutral-300"}`}>
                          {item.name}
                          {item.quantity > 1 && <span className="ml-1 text-[10px] text-neutral-600">×{item.quantity}</span>}
                        </p>
                        {item.assignee && <span className="text-[10px] text-neutral-600">{item.assignee}</span>}
                        <button
                          onClick={() => deletePacking.mutate(item.id)}
                          className="text-[10px] text-neutral-800 opacity-0 transition-opacity hover:text-red-700 group-hover:opacity-100"
                        >
                          remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between">
            <p className="text-[10px] tracking-[0.2em] text-neutral-700">
              TO-DOS <span className="text-neutral-800">{doneCount}/{todos.length}</span>
            </p>
          </div>
          <TodoForm
            pending={createTodo.isPending}
            onSubmit={(body) => createTodo.mutate({ ...body, trip_id: tripId })}
          />

          {todos.length === 0 ? (
            <p className="mt-2 text-[10px] text-neutral-800">No to-dos yet.</p>
          ) : (
            <div className="mt-3 divide-y divide-neutral-900">
              {todos.map((todo) => (
                <div key={todo.id} className="group flex items-center gap-3 py-1.5">
                  <button
                    onClick={() => toggleTodo.mutate({ id: todo.id, is_done: !todo.is_done })}
                    className={`flex h-4 w-4 shrink-0 items-center justify-center border text-[9px] transition-colors ${
                      todo.is_done
                        ? "border-emerald-800 bg-emerald-900/40 text-emerald-500"
                        : "border-neutral-700 text-transparent hover:border-neutral-500"
                    }`}
                  >
                    ✓
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-sm ${todo.is_done ? "text-neutral-700 line-through" : "text-neutral-300"}`}>{todo.title}</p>
                    <div className="flex gap-3 text-[10px] text-neutral-700">
                      {todo.due_date && <span>{new Date(todo.due_date).toLocaleDateString("de-CH")}</span>}
                      {todo.assignee && <span>{todo.assignee}</span>}
                    </div>
                  </div>
                  <span className="text-[9px] text-amber-700">{"!".repeat(Math.max(0, 6 - todo.priority))}</span>
                  <button
                    onClick={() => deleteTodo.mutate(todo.id)}
                    className="text-[10px] text-neutral-800 opacity-0 transition-opacity hover:text-red-700 group-hover:opacity-100"
                  >
                    remove
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function PackingForm({
  pending,
  categories,
  onSubmit,
}: {
  pending: boolean;
  categories: string[];
  onSubmit: (body: Record<string, unknown>) => void;
}) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState("General");
  const [quantity, setQuantity] = useState("1");
  const [assignee, setAssignee] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    onSubmit({
      name: name.trim(),
      category,
      quantity: Math.max(1, parseInt(quantity) || 1),
      assignee: assignee.trim() || null,
    });
    setName(""); setQuantity("1"); setAssignee("");
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
      <input
        value={name} onChange={(e) => setName(e.target.value)} placeholder="Add item"
        className="min-w-32 flex-1 border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none"
      />
      <select
        value={category} onChange={(e) => setCategory(e.target.value)}
        className="border border-neutral-800 bg-neutral-950 px-1.5 py-0.5 text-[10px] text-neutral-400 focus:border-neutral-600 focus:outline-none"
      >
        {categories.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <input
        type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)}
        className="w-12 border-b border-neutral-800 bg-transparent pb-1 text-center text-xs text-neutral-300 focus:border-neutral-600 focus:outline-none"
      />
      <input
        value={assignee} onChange={(e) => setAssignee(e.target.value)} placeholder="who"
        className="w-20 border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none"
      />
      <button
        type="submit" disabled={pending}
        className="border border-neutral-800 px-3 py-1 text-[10px] tracking-wider text-neutral-500 hover:border-neutral-600 hover:text-neutral-300 disabled:opacity-50"
      >
        ADD
      </button>
    </form>
  );
}

function TodoForm({ pending, onSubmit }: { pending: boolean; onSubmit: (body: Record<string, unknown>) => void }) {
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState("3");
  const [assignee, setAssignee] = useState("");

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit({
      title: title.trim(),
      due_date: dueDate || null,
      priority: parseInt(priority) || 3,
      assignee: assignee.trim() || null,
    });
    setTitle(""); setDueDate(""); setAssignee("");
  }

  return (
    <form onSubmit={submit} className="flex flex-wrap items-center gap-2">
      <input
        value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Add to-do"
        className="min-w-32 flex-1 border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none"
      />
      <input
        type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)}
        className="border-b border-neutral-800 bg-transparent pb-1 text-[10px] text-neutral-400 focus:border-neutral-600 focus:outline-none"
      />
      <select
        value={priority} onChange={(e) => setPriority(e.target.value)}
        className="border border-neutral-800 bg-neutral-950 px-1.5 py-0.5 text-[10px] text-neutral-400 focus:border-neutral-600 focus:outline-none"
      >
        <option value="1">high</option>
        <option value="2">med+</option>
        <option value="3">medium</option>
        <option value="4">low</option>
        <option value="5">someday</option>
      </select>
      <input
        value={assignee} onChange={(e) => setAssignee(e.target.value)} placeholder="who"
        className="w-20 border-b border-neutral-800 bg-transparent pb-1 text-xs text-neutral-300 placeholder-neutral-700 focus:border-neutral-600 focus:outline-none"
      />
      <button
        type="submit" disabled={pending}
        className="border border-neutral-800 px-3 py-1 text-[10px] tracking-wider text-neutral-500 hover:border-neutral-600 hover:text-neutral-300 disabled:opacity-50"
      >
        ADD
      </button>
    </form>
  );
}
