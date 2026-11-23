import { useCallback, useEffect, useState } from "react";
import { FeedbackCard } from "../components/FeedbackCard";
import { FeedbackForm } from "../components/FeedbackForm";
import { Modal } from "../components/Modal";
import { Stars } from "../components/Stars";
import { api } from "../lib/api";
import { errorMessage, formatRating } from "../lib/format";
import type { EventItem, Feedback, Stats } from "../lib/types";

const PAGE = 12;
export const BRAND = "thriftbynda";
export const TAGLINE = "Jasa ticketing konser & event, amanah sampai tiket di tangan.";

export default function Home() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [filter, setFilter] = useState<string | null>(null);
  const [items, setItems] = useState<Feedback[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);

  useEffect(() => {
    api.listEvents().then(setEvents).catch(() => {});
    api.stats().then(setStats).catch(() => {});
  }, []);

  const load = useCallback(async (eventId: string | null, offset: number) => {
    setLoading(true);
    setError("");
    try {
      const res = await api.listApproved({ eventId, offset, limit: PAGE });
      setItems((prev) => (offset === 0 ? res.items : [...prev, ...res.items]));
      setHasMore(res.hasMore);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(filter, 0);
  }, [filter, load]);

  const closeForm = useCallback(() => setFormOpen(false), []);
  // Chip filter: hanya event yang sudah punya testimoni tampil.
  const chips = events.filter((e) => (stats?.perEvent[e.id] ?? 0) > 0);

  return (
    <div className="min-h-dvh">
      {api.mode === "demo" && (
        <div className="bg-amber-100 px-4 py-2 text-center text-xs font-medium text-amber-900">
          Mode demo: data hanya tersimpan di browser ini. Isi <code>.env</code> untuk memakai Supabase.
        </div>
      )}

      <header className="relative overflow-hidden bg-brand-800 text-white">
        <div className="pointer-events-none absolute -top-24 -right-24 h-72 w-72 rounded-full bg-brand-500/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 h-72 w-72 rounded-full bg-brand-600/50 blur-3xl" />
        <div className="relative mx-auto max-w-5xl px-4 pt-10 pb-12 sm:px-6 sm:pt-14 sm:pb-16">
          <p className="text-sm font-semibold tracking-wide text-brand-200 uppercase">Testimoni pelanggan</p>
          <h1 className="mt-2 text-4xl font-extrabold tracking-tight sm:text-5xl">{BRAND}</h1>
          <p className="mt-3 max-w-xl text-base text-brand-100 sm:text-lg">{TAGLINE}</p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
            <button className="btn bg-white px-6 py-3 text-base text-brand-800 shadow-lg hover:bg-brand-50" onClick={() => setFormOpen(true)}>
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" />
              </svg>
              Tulis Feedback
            </button>
            {stats && stats.total > 0 && (
              <div className="flex items-center gap-3">
                <span className="text-3xl font-extrabold">{formatRating(stats.average)}</span>
                <div>
                  <Stars value={Math.round(stats.average)} size="md" />
                  <p className="text-sm text-brand-100">dari {stats.total} ulasan</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {chips.length > 0 && (
          <nav aria-label="Filter artis" className="-mx-4 mb-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:px-0">
            <Chip active={filter === null} onClick={() => setFilter(null)} label="Semua" count={stats?.total} />
            {chips.map((e) => (
              <Chip key={e.id} active={filter === e.id} onClick={() => setFilter(e.id)} label={e.name} count={stats?.perEvent[e.id]} />
            ))}
          </nav>
        )}

        {error && (
          <div className="card p-6 text-center">
            <p className="text-red-700">{error}</p>
            <button className="btn-ghost mt-4" onClick={() => load(filter, 0)}>Coba lagi</button>
          </div>
        )}

        {!error && !loading && items.length === 0 && (
          <div className="card px-6 py-14 text-center">
            <p className="text-lg font-semibold">Belum ada testimoni di sini.</p>
            <p className="mt-1 text-stone-500">Jadilah yang pertama berbagi pengalaman!</p>
            <button className="btn-primary mt-5" onClick={() => setFormOpen(true)}>Tulis Feedback</button>
          </div>
        )}

        <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((f) => <FeedbackCard key={f.id} f={f} />)}
          {loading && items.length === 0 && Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="card h-44 animate-pulse bg-stone-100" />
          ))}
        </div>

        {hasMore && (
          <div className="mt-8 text-center">
            <button className="btn-ghost" disabled={loading} onClick={() => load(filter, items.length)}>
              {loading ? "Memuat…" : "Muat lagi"}
            </button>
          </div>
        )}
      </main>

      <footer className="border-t border-stone-200 py-8 text-center text-sm text-stone-500">
        © {new Date().getFullYear()} {BRAND}
      </footer>

      {/* Tombol mengambang di HP supaya "Tulis Feedback" selalu terjangkau */}
      {!formOpen && (
        <button className="btn-primary fixed right-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 px-5 py-3 shadow-lg sm:hidden" onClick={() => setFormOpen(true)}>
          Tulis Feedback
        </button>
      )}

      {formOpen && (
        <Modal title="Tulis Feedback" onClose={closeForm}>
          <FeedbackForm events={events} onDone={closeForm} />
        </Modal>
      )}
    </div>
  );
}

function Chip({ active, onClick, label, count }: { active: boolean; onClick: () => void; label: string; count?: number }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${
        active ? "border-brand-700 bg-brand-700 text-white" : "border-stone-300 bg-white text-ink hover:border-brand-300"
      }`}
    >
      {label}
      {count !== undefined && <span className={`ml-1.5 ${active ? "text-brand-100" : "text-stone-400"}`}>{count}</span>}
    </button>
  );
}
