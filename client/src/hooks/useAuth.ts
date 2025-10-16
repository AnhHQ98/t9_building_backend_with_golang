import { useEffect, useState } from "react";
import { api } from "../lib/api";

export type User = { id: number; name?: string; email: string };

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const token = localStorage.getItem("token");
    if (!token) { setAuthLoading(false); return; }

    (async () => {
      try {
        const { data } = await api.get<User>("/me");
        if (mounted) setUser(data);
      } catch {
        // 🔴 Không xóa token ở đây nữa — tránh loop kẹt ở /login
      } finally {
        if (mounted) setAuthLoading(false);
      }
    })();

    return () => { mounted = false; };
  }, []);

  const logout = async () => {
    try { await api.post("/logout"); } catch {}
    localStorage.removeItem("token");
    window.location.href = "/login";
  };

  return { user, setUser, authLoading, logout };
}
