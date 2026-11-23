import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BRAND } from "../../lib/brand";
import { api } from "../../lib/api";
import { resetDemo } from "../../lib/demoApi";
import { Dashboard } from "./Dashboard";
import { Login } from "./Login";

type Auth = "loading" | "out" | "not-admin" | "admin";

export default function AdminPage() {
  const [auth, setAuth] = useState<Auth>("loading");
  const [email, setEmail] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const e = await api.getUserEmail();
    setEmail(e);
    if (!e) return setAuth("out");
    try {
      setAuth((await api.isAdmin()) ? "admin" : "not-admin");
    } catch {
      setAuth("not-admin");
    }
  }, []);

  useEffect(() => {
    refresh();
    return api.onAuthChange(refresh);
  }, [refresh]);

  useEffect(() => {
    document.title = `Admin - ${BRAND}`;
  }, []);

  return (
    <div className="min-h-dvh">
      {api.mode === "demo" && (
        <div className="bg-amber-100 px-4 py-2 text-center text-xs font-medium text-amber-900">
          Mode demo: login dengan email dan password apa saja.{" "}
          <button className="underline" onClick={() => { resetDemo(); location.reload(); }}>Reset data demo</button>
        </div>
      )}
      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <Link to="/" className="text-lg font-bold tracking-tight whitespace-nowrap">
            {BRAND} <span className="font-medium text-ink/40">/ admin</span>
          </Link>
          <div className="flex items-center gap-2">
            <a href="/" target="_blank" rel="noopener" className="btn-ghost px-3 py-1.5 whitespace-nowrap" aria-label="Lihat website" title="Lihat website">
              <span className="hidden sm:inline">Lihat website</span>
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8" /></svg>
            </a>
            {email && (
              <>
                <span className="hidden text-sm text-ink/50 md:inline">{email}</span>
                <button className="btn-ghost px-3.5 py-1.5" onClick={() => api.signOut()}>Keluar</button>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 pb-24 sm:px-6">
        {auth === "loading" && <p className="py-6 text-ink/50">Memuat…</p>}
        {auth === "out" && <Login />}
        {auth === "not-admin" && (
          <div className="card mx-auto mt-10 max-w-sm p-6 text-center">
            <p className="font-semibold">Akun ini bukan admin.</p>
            <button className="btn-ghost mt-4" onClick={() => api.signOut()}>Keluar</button>
          </div>
        )}
        {auth === "admin" && <Dashboard />}
      </main>
    </div>
  );
}
