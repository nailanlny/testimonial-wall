import { useCallback, useEffect, useState } from "react";
import { FeedbackCard } from "../components/FeedbackCard";
import { FeedbackForm } from "../components/FeedbackForm";
import { Modal } from "../components/Modal";
import { Stars } from "../components/Stars";
import { api } from "../lib/api";
import { errorMessage, formatRating } from "../lib/format";
import { SourceIcon, type Source } from "../lib/sources";
import type { EventItem, Feedback, Stats } from "../lib/types";

const PAGE = 12;
export const BRAND = "thriftbynda";
export const TAGLINE = "Jasa ticketing konser & event, amanah sampai tiket di tangan.";
export const INFO = ["#testithriftbynda", "since 2023", "Rek BCA a/n A****** A***"];
export const SOCIALS: { source: Source; label: string; handle: string; href: string }[] = [
  { source: "instagram", label: "Instagram", handle: "@thriftbynda", href: "https://www.instagram.com/thriftbynda" },
  { source: "threads", label: "Threads", handle: "@thriftbynda", href: "https://www.threads.com/@thriftbynda" },
  { source: "x", label: "X", handle: "@thriftbynda", href: "https://x.com/thriftbynda" },
];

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
          <ul className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-brand-100">
            {INFO.map((t, i) => (
              <li key={t} className="flex items-center gap-2">
                {i > 0 && <span aria-hidden="true" className="text-brand-300">·</span>}
                <span className={t.startsWith("#") ? "font-semibold text-white" : ""}>{t}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-sm text-brand-200">Order & info tiket via DM:</span>
            {SOCIALS.map((s) => (
              <a
                key={s.source}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${s.label} ${s.handle}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-sm font-semibold text-white ring-1 ring-white/20 transition hover:bg-white/20"
              >
                <SourceIcon source={s.source} className="h-4 w-4" />
                {s.label}
              </a>
            ))}
          </div>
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
          <nav aria-label="Filter artis" className="-mx-4 mb-8 flex snap-x gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
            <CoverTile active={filter === null} onClick={() => setFilter(null)} label="Semua" count={stats?.total} cover={null} />
            {chips.map((e) => (
              <CoverTile key={e.id} active={filter === e.id} onClick={() => setFilter(e.id)} label={e.name} count={stats?.perEvent[e.id]} cover={e.cover_url} />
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

        <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
          {items.map((f) => <FeedbackCard key={f.id} f={f} />)}
          {loading && items.length === 0 && Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="card mb-4 h-44 break-inside-avoid animate-pulse bg-stone-100" />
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

/** Kartu filter artis: cover (atau inisial di atas gradasi kalau belum ada cover), nama, jumlah ulasan. */
function CoverTile({ active, onClick, label, count, cover }: {
  active: boolean; onClick: () => void; label: string; count?: number; cover: string | null;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`group relative h-36 w-28 shrink-0 snap-start overflow-hidden rounded-2xl text-left transition sm:h-40 sm:w-32 ${
        active ? "ring-3 ring-brand-600 ring-offset-2 ring-offset-paper" : "opacity-90 hover:opacity-100"
      }`}
    >
      {cover ? (
        <img src={cover} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105" />
      ) : (
        <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-brand-600 to-brand-900 text-4xl font-extrabold text-white/80">
          {label === "Semua" ? "★" : label.charAt(0).toUpperCase()}
        </div>
      )}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-3 pt-8 pb-2.5 text-white">
        <p className="line-clamp-2 text-sm leading-tight font-bold">{label}</p>
        {count !== undefined && <p className="text-xs text-white/75">{count} ulasan</p>}
      </div>
    </button>
  );
}
