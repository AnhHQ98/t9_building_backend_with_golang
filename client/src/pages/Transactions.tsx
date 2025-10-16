import { useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";
import AddTransactionForm from "../components/AddTransactionForm";
import TransactionList from "../components/TransactionList";

export type Tx = {
  id: number;
  title: string;
  amount: number;
  created_at: string; // YYYY-MM-DD
};

const LS_KEY = "tx_items_v1";

// parse "2025-10-16" -> number for sort (bigger = newer)
function dateKey(d: string) {
  const [y, m, day] = d.split("-").map(Number);
  return y * 10000 + m * 100 + day;
}

export default function TransactionsPage() {
  const [items, setItems] = useState<Tx[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // UI: search & month filter
  const [q, setQ] = useState("");
  const [month, setMonth] = useState<string>("all"); // "all" | "YYYY-MM"

  // ---- load data: ưu tiên localStorage; nếu trống thì fetch API rồi lưu lại
  useEffect(() => {
    const fromLS = localStorage.getItem(LS_KEY);
    if (fromLS) {
      try {
        const parsed: Tx[] = JSON.parse(fromLS);
        setItems(parsed);
        setLoading(false);
        return;
      } catch {}
    }
    api
      .get<Tx[]>("/transactions")
      .then((res) => {
        // sort newest first
        const sorted = [...res.data].sort(
          (a, b) => dateKey(b.created_at) - dateKey(a.created_at)
        );
        setItems(sorted);
        localStorage.setItem(LS_KEY, JSON.stringify(sorted));
      })
      .catch((err) =>
        setError(err?.response?.data?.error || "Cannot load transactions")
      )
      .finally(() => setLoading(false));
  }, []);

  // helper: persist every time items change
  useEffect(() => {
    if (!loading) localStorage.setItem(LS_KEY, JSON.stringify(items));
  }, [items, loading]);

  // ---- CRUD handlers
  const handleAdd = async (data: Omit<Tx, "id">) => {
    const res = await api.post("/transactions", data);
    const newTx: Tx = res.data.data || { id: Math.random(), ...data };
    setItems((prev) =>
      [newTx, ...prev].sort(
        (a, b) => dateKey(b.created_at) - dateKey(a.created_at)
      )
    );
  };

  const handleDelete = async (id: number) => {
    await api.delete(`/transactions/${id}`);
    setItems((prev) => prev.filter((t) => t.id !== id));
  };

  const handleUpdate = async (id: number, data: Omit<Tx, "id">) => {
    const res = await api.put(`/transactions/${id}`, data);
    const updated: Tx = res.data.data || { id, ...data };
    setItems((prev) =>
      prev
        .map((t) => (t.id === id ? updated : t))
        .sort((a, b) => dateKey(b.created_at) - dateKey(a.created_at))
    );
  };

  // ---- filter options (tháng)
  const monthOptions = useMemo(() => {
    // unique "YYYY-MM" from items, desc
    const set = new Set(
      items.map((t) => t.created_at.slice(0, 7)).filter(Boolean)
    );
    return Array.from(set).sort().reverse();
  }, [items]);

  // ---- apply filters
  const visibleItems = useMemo(() => {
    let out = items;
    if (q.trim()) {
      const k = q.trim().toLowerCase();
      out = out.filter((t) => t.title.toLowerCase().includes(k));
    }
    if (month !== "all") {
      out = out.filter((t) => t.created_at.startsWith(month));
    }
    return out;
  }, [items, q, month]);

  const total = visibleItems.reduce((sum, t) => sum + t.amount, 0);

  if (loading) return <div className="p-6 text-white">Loading…</div>;
  if (error) return <div className="p-6 text-red-400">{error}</div>;

  const clearLocal = () => {
    if (confirm("Xóa dữ liệu cục bộ (localStorage)?")) {
      localStorage.removeItem(LS_KEY);
      // reload từ API mặc định
      api.get<Tx[]>("/transactions").then((res) => {
        const sorted = [...res.data].sort(
          (a, b) => dateKey(b.created_at) - dateKey(a.created_at)
        );
        setItems(sorted);
      });
      setQ("");
      setMonth("all");
    }
  };

  return (
    <div className="p-6 space-y-6 text-white max-w-2xl mx-auto">
      <h1 className="text-3xl font-extrabold">Danh sách giao dịch</h1>

      {/* Tổng cộng + filter bar */}
      <div className="bg-neutral-800 p-4 rounded-xl space-y-3">
        <div className="flex items-center justify-between text-lg font-semibold">
          <span>Tổng cộng (đang hiển thị):</span>
          <span className={total >= 0 ? "text-green-400" : "text-red-400"}>
            {total.toLocaleString()}₫
          </span>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            className="flex-1 px-3 py-2 rounded-lg bg-neutral-900"
            placeholder="Tìm theo tên giao dịch…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <select
            className="px-3 py-2 rounded-lg bg-neutral-900"
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          >
            <option value="all">Tất cả tháng</option>
            {monthOptions.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
          <button
            onClick={clearLocal}
            className="px-3 py-2 rounded-lg bg-neutral-700 hover:bg-neutral-600"
            title="Xóa dữ liệu đã lưu trên trình duyệt"
          >
            Reset dữ liệu
          </button>
        </div>
      </div>

      {/* Form thêm giao dịch */}
      <AddTransactionForm onAdd={handleAdd} />

      {/* Danh sách giao dịch (đã lọc) */}
      <TransactionList
        items={visibleItems}
        onDelete={handleDelete}
        onUpdate={handleUpdate}
      />
    </div>
  );
}
