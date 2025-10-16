import { useState } from "react";
import type { Tx } from "../pages/Transactions";

interface Props {
  items: Tx[];
  onDelete: (id: number) => void;
  onUpdate: (id: number, data: Omit<Tx, "id">) => void;
}

export default function TransactionList({ items, onDelete, onUpdate }: Props) {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editAmount, setEditAmount] = useState<number | string>("");
  const [editDate, setEditDate] = useState("");

  if (items.length === 0) return <div>Không có giao dịch nào.</div>;

  const startEdit = (t: Tx) => {
    setEditingId(t.id);
    setEditTitle(t.title);
    setEditAmount(t.amount);
    setEditDate(t.created_at);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditTitle("");
    setEditAmount("");
    setEditDate("");
  };

  const saveEdit = () => {
    if (editingId == null) return;
    onUpdate(editingId, {
      title: editTitle,
      amount: parseFloat(editAmount as string),
      created_at: editDate,
    });
    cancelEdit();
  };

  return (
    <div className="space-y-2">
      {items.map((t) => {
        const isEditing = editingId === t.id;
        return (
          <div
            key={t.id}
            className="rounded-lg bg-neutral-900 p-3 flex justify-between items-center"
          >
            {isEditing ? (
              <>
                <div className="flex-1 pr-3 space-y-2">
                  <input
                    className="w-full px-3 py-2 rounded-lg bg-neutral-800"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <input
                      className="w-1/2 px-3 py-2 rounded-lg bg-neutral-800"
                      type="number"
                      value={editAmount}
                      onChange={(e) => setEditAmount(e.target.value)}
                    />
                    <input
                      className="w-1/2 px-3 py-2 rounded-lg bg-neutral-800"
                      type="date"
                      value={editDate}
                      onChange={(e) => setEditDate(e.target.value)}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={saveEdit}
                    className="px-3 py-2 rounded-lg bg-green-600 hover:bg-green-500 text-sm"
                  >
                    Lưu
                  </button>
                  <button
                    onClick={cancelEdit}
                    className="px-3 py-2 rounded-lg bg-neutral-700 hover:bg-neutral-600 text-sm"
                  >
                    Hủy
                  </button>
                </div>
              </>
            ) : (
              <>
                <div>
                  <div className="font-semibold">{t.title}</div>
                  <div className="text-sm opacity-70">{t.created_at}</div>
                </div>
                <div className="flex items-center gap-3">
                  <div
                    className={`font-bold ${
                      t.amount >= 0 ? "text-green-400" : "text-red-400"
                    }`}
                  >
                    {t.amount.toLocaleString()}₫
                  </div>
                  <button
                    onClick={() => startEdit(t)}
                    className="text-blue-400 hover:text-blue-300 text-sm"
                  >
                    ✏️
                  </button>
                  <button
                    onClick={() => onDelete(t.id)}
                    className="text-red-400 hover:text-red-300 text-sm"
                  >
                    ❌
                  </button>
                </div>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
