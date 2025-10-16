import { useState } from "react";
import { api } from "../lib/api";
import { Link } from "react-router-dom";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true); setError(null);
    try {
      const { data } = await api.post<{ token: string }>("/register", { name, email, password });
      localStorage.setItem("token", data.token);
      api.defaults.headers.common["Authorization"] = `Bearer ${data.token}`;
      await api.get("/me").catch(() => {});
      window.location.href = "/";
    } catch (e: any) {
      setError(e?.response?.data?.error || "Register failed");
    } finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <form onSubmit={submit} className="w-full max-w-sm space-y-3 bg-neutral-900 p-6 rounded-2xl">
        <h1 className="text-2xl font-extrabold">Đăng ký</h1>
        {error && <div className="text-red-400 text-sm">{error}</div>}
        <input className="w-full px-3 py-2 rounded-xl bg-neutral-800"
               placeholder="Tên" value={name} onChange={e=>setName(e.target.value)} />
        <input className="w-full px-3 py-2 rounded-xl bg-neutral-800"
               placeholder="Email" value={email} onChange={e=>setEmail(e.target.value)} />
        <input className="w-full px-3 py-2 rounded-xl bg-neutral-800"
               placeholder="Mật khẩu" type="password"
               value={password} onChange={e=>setPassword(e.target.value)} />
        <button type="submit" disabled={loading}
                className="w-full px-4 py-2 rounded-xl bg-neutral-700 hover:bg-neutral-600">
          {loading ? "Đang đăng ký..." : "Đăng ký"}
        </button>
        <div className="text-sm text-center">
          Đã có tài khoản? <Link to="/login" className="text-blue-400 hover:underline">Đăng nhập</Link>
        </div>
      </form>
    </div>
  );
}
