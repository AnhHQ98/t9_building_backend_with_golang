import { useState } from "react";
import type { Tx } from "../pages/Transactions";

interface Props {
  onAdd: (data: Omit<Tx, "id">) => void;
}

export default function AddTransactionForm({ onAdd }: Props) {
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState<number | string>("");
  const [date, setDate] = useState("");

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title || !amount || !date) {
      alert("Vui lòng nhập đầy đủ thông tin!");
      return;
    }
    onAdd({
      title,
      amount: parseFloat(amount as string),
      created_at: date,
    });
    setTitle("");
    setAmount("");
    setDate("");
  };

  return (
    <form onSubmit={submit} className="bg-neutral-900 p-4 rounded-xl space-y-3">
      <h2 className="text-xl font-bold mb-2">Thêm giao dịch mới</h2>
      <input
        className="w-full px-3 py-2 rounded-lg bg-neutral-800"
        placeholder="Tên giao dịch"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
      />
      <input
        className="w-full px-3 py-2 rounded-lg bg-neutral-800"
        placeholder="Số tiền (VD: -50000 hoặc 2000000)"
        type="number"
        value={amount}
        onChange={(e) => setAmount(e.target.value)}
      />
      <input
        className="w-full px-3 py-2 rounded-lg bg-neutral-800"
        placeholder="Ngày (YYYY-MM-DD)"
        type="date"
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />
      <button
        type="submit"
        className="w-full bg-blue-600 hover:bg-blue-500 rounded-lg py-2 font-semibold"
      >
        Thêm giao dịch
      </button>
    </form>
  );
}
