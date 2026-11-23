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
  // Daftar event: semua event aktif (cover 4:5), yang punya testimoni di depan. Sekaligus jadi filter.
  const chips = events
    .filter((e) => e.is_active || (stats?.perEvent[e.id] ?? 0) > 0)
    .sort((a, b) => Number((stats?.perEvent[b.id] ?? 0) > 0) - Number((stats?.perEvent[a.id] ?? 0) > 0));

  return (
    <div className="min-h-dvh">
      {api.mode === "demo" && (
        <div className="bg-amber-100 px-4 py-2 text-center text-xs font-medium text-amber-900">
          Mode demo: data hanya tersimpan di browser ini. Isi <code>.env</code> untuk memakai Supabase.
        </div>
      )}

      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto max-w-5xl px-4 pt-6 pb-7 sm:px-6 sm:pt-8 sm:pb-9">
          <div className="flex items-center justify-between gap-4">
            <p className="text-lg font-bold tracking-tight">{BRAND}</p>
            <nav aria-label="Media sosial" className="flex items-center gap-1.5">
              {SOCIALS.map((s) => (
                <a
                  key={s.source}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`${s.label} ${s.handle}`}
                  title={`${s.label} ${s.handle}`}
                  className="grid h-9 w-9 place-items-center rounded-full border border-ink/10 text-ink transition hover:border-ink hover:bg-ink hover:text-white"
                >
                  <SourceIcon source={s.source} className="h-4 w-4" />
                </a>
              ))}
            </nav>
          </div>

          <div className="mt-6 grid gap-6 sm:mt-8 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <p className="text-xs font-semibold tracking-[0.14em] text-ink/50 uppercase">Testimoni pelanggan</p>
              <h1 className="mt-2 max-w-2xl text-3xl leading-[1.1] font-semibold tracking-[-0.03em] sm:text-[2.75rem]">{TAGLINE}</h1>
              <ul className="mt-4 flex flex-wrap items-center gap-2 text-[13px]">
                {INFO.map((t) => (
                  <li key={t} className={`rounded-full border px-3 py-1 ${t.startsWith("#") ? "border-ink bg-ink font-semibold text-white" : "border-ink/10 text-ink/70"}`}>
                    {t}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-4 md:flex-col md:items-end">
              {stats && stats.total > 0 && (
                <div className="flex items-center gap-3">
                  <span className="text-4xl font-semibold tracking-[-0.03em]">{formatRating(stats.average)}</span>
                  <div>
                    <Stars value={Math.round(stats.average)} size="md" />
                    <p className="text-sm text-ink/60">dari {stats.total} ulasan</p>
                  </div>
                </div>
              )}
              <button className="btn-primary hidden px-6 py-3 text-base sm:inline-flex" onClick={() => setFormOpen(true)}>
                Tulis Feedback
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14M13 6l6 6-6 6" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-6 pb-28 sm:px-6 sm:py-10">
        {chips.length > 0 && (
          <section aria-labelledby="ev-title" className="mb-8">
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h2 id="ev-title" className="text-lg font-semibold tracking-[-0.02em]">Event #testithriftbynda</h2>
              <span className="text-sm text-ink/50">{chips.length} event</span>
            </div>
            <nav aria-label="Filter artis" className="-mx-4 flex snap-x scroll-px-4 gap-3 overflow-x-auto px-4 pt-1 pb-3 sm:-mx-1.5 sm:scroll-px-1.5 sm:px-1.5">
              <CoverTile active={filter === null} onClick={() => setFilter(null)} label="Semua" count={stats?.total} cover={null} />
              {chips.map((e) => (
                <CoverTile key={e.id} active={filter === e.id} onClick={() => setFilter(e.id)} label={e.name} count={stats?.perEvent[e.id] ?? 0} cover={e.cover_url} />
              ))}
            </nav>
          </section>
        )}

        <h2 className="mb-3 text-lg font-semibold tracking-[-0.02em]">
          {filter ? `Testimoni ${events.find((e) => e.id === filter)?.name ?? ""}` : "Testimoni"}
        </h2>

        {error && (
          <div className="card p-6 text-center">
            <p className="text-red-700">{error}</p>
            <button className="btn-ghost mt-4" onClick={() => load(filter, 0)}>Coba lagi</button>
          </div>
        )}

        {!error && !loading && items.length === 0 && (
          <div className="card mx-auto max-w-xl px-6 py-12 text-center sm:py-16">
            <div className="relative mx-auto mb-6 h-24 w-24">
              <div className="absolute inset-0 rotate-6 rounded-3xl bg-brand-100" />
              <div className="absolute inset-0 -rotate-6 rounded-3xl bg-brand-50 ring-1 ring-brand-200" />
              <svg viewBox="0 0 24 24" className="relative mx-auto mt-6 h-12 w-12 text-brand-600" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-4.9A8 8 0 1 1 21 12z" />
                <path d="M12 8.6l1 2 2.2.3-1.6 1.5.4 2.2-2-1-2 1 .4-2.2-1.6-1.5 2.2-.3z" fill="currentColor" stroke="none" />
              </svg>
            </div>
            {filter ? (
              <>
                <p className="text-xl font-bold">Belum ada testimoni untuk artis ini</p>
                <p className="mt-2 text-stone-500">Pernah beli tiket ini lewat {BRAND}? Ceritakan pengalamanmu.</p>
              </>
            ) : (
              <>
                <p className="text-xl font-bold">Jadilah yang pertama!</p>
                <p className="mt-2 text-stone-500">
                  Testimoni pelanggan {BRAND} akan muncul di sini. Pernah pakai jasa kami? Bagikan ceritamu, termasuk foto e-ticket atau momen konsernya.
                </p>
              </>
            )}
            <div className="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
              <button className="btn-primary px-6 py-3" onClick={() => setFormOpen(true)}>Tulis Feedback</button>
              {filter && <button className="btn-ghost" onClick={() => setFilter(null)}>Lihat semua testimoni</button>}
            </div>
            {!filter && (
              <p className="mt-6 text-sm text-stone-500">
                Sementara itu, cek bukti transaksi di{" "}
                {SOCIALS.map((s, i) => (
                  <span key={s.source}>
                    {i > 0 && (i === SOCIALS.length - 1 ? " atau " : ", ")}
                    <a href={s.href} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 underline-offset-2 hover:underline">{s.label}</a>
                  </span>
                ))}{" "}
                kami.
              </p>
            )}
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
        <button className="btn-primary fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 py-3.5 text-base shadow-[0_10px_30px_-8px_rgba(0,1,22,.5)] sm:hidden" onClick={() => setFormOpen(true)}>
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

/** Kartu event: cover 4:5 (seperti post Instagram) dengan nama & jumlah ulasan di bawahnya, supaya teks poster tidak tertimpa. */
function CoverTile({ active, onClick, label, count, cover }: {
  active: boolean; onClick: () => void; label: string; count?: number; cover: string | null;
}) {
  return (
    <button onClick={onClick} aria-pressed={active} className="group w-32 shrink-0 snap-start text-left sm:w-40">
      <div
        className={`relative aspect-[4/5] overflow-hidden rounded-2xl bg-ink transition ${
          active ? "ring-2 ring-ink ring-offset-2 ring-offset-paper" : "opacity-90 group-hover:opacity-100"
        }`}
      >
        {cover ? (
          <img src={cover} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105" />
        ) : (
          <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-brand-600 to-brand-900 text-4xl font-semibold text-white/80">
            {label === "Semua" ? "★" : label.charAt(0).toUpperCase()}
          </div>
        )}
      </div>
      <p className={`mt-2 line-clamp-1 text-sm leading-tight ${active ? "font-semibold text-ink" : "font-medium text-ink/80"}`}>{label}</p>
      {count !== undefined && <p className="text-xs text-ink/50">{count > 0 ? `${count} ulasan` : "Belum ada ulasan"}</p>}
    </button>
  );
}
