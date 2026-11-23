import { useState, type FormEvent } from "react";
import { api } from "../../lib/api";
import { errorMessage } from "../../lib/format";

export function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) return setError("Isi email dan password dulu.");
    setBusy(true);
    setError("");
    try {
      await api.signIn(email.trim(), password);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="card mx-auto mt-10 max-w-sm space-y-4 p-6 sm:p-7">
      <div>
        <h1 className="text-xl font-semibold tracking-[-0.02em]">Masuk admin</h1>
        <p className="mt-1 text-sm text-ink/50">Kelola testimoni dan daftar event.</p>
      </div>
      <div>
        <label htmlFor="ad-email" className="label">Email</label>
        <input id="ad-email" type="email" className="input" value={email} onChange={(e) => { setEmail(e.target.value); setError(""); }} autoComplete="username" aria-invalid={!!error} />
      </div>
      <div>
        <label htmlFor="ad-pw" className="label">Password</label>
        <div className="relative">
          <input
            id="ad-pw"
            type={showPw ? "text" : "password"}
            className="input pr-12"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setError(""); }}
            autoComplete="current-password"
            aria-invalid={!!error}
          />
          <button
            type="button"
            onClick={() => setShowPw((v) => !v)}
            aria-label={showPw ? "Sembunyikan password" : "Lihat password"}
            aria-pressed={showPw}
            className="absolute top-1/2 right-2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-ink/50 hover:bg-ink/5 hover:text-ink"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
              {showPw && <path d="M4 4l16 16" />}
            </svg>
          </button>
        </div>
      </div>
      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700" role="alert">{error}</p>
      )}
      <button className="btn-primary w-full py-3" disabled={busy}>{busy ? "Masuk…" : "Masuk"}</button>
    </form>
  );
}
