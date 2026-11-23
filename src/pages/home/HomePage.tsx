import { useCallback, useEffect, useRef, useState } from "react";
import { DemoBanner } from "../../components/DemoBanner";
import { FeedbackCard } from "../../components/FeedbackCard";
import { FeedbackForm } from "../../components/FeedbackForm";
import { ChevronIcon, CloseIcon } from "../../components/icons";
import { Modal } from "../../components/Modal";
import { api } from "../../lib/api";
import { BRAND } from "../../lib/brand";
import { errorMessage } from "../../lib/format";
import type { EventItem, Feedback, Sort, Stats } from "../../lib/types";
import { EmptyState } from "./EmptyState";
import { EventCarousel } from "./EventCarousel";
import { Hero } from "./Hero";
import { TopBar } from "./TopBar";

const PAGE_SIZE = 12;
const SORTS: { id: Sort; label: string }[] = [
  { id: "newest", label: "Terbaru" },
  { id: "rating", label: "Rating tertinggi" },
  { id: "photo", label: "Dengan foto" },
];

export default function HomePage() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [filter, setFilter] = useState<string | null>(null);
  const [sort, setSort] = useState<Sort>("newest");
  const [items, setItems] = useState<Feedback[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formOpen, setFormOpen] = useState(false);
  const heroCta = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    api.listEvents().then(setEvents).catch(() => {});
    api.stats().then(setStats).catch(() => {});
  }, []);

  const load = useCallback(async (eventId: string | null, sort: Sort, offset: number) => {
    setLoading(true);
    setError("");
    try {
      const res = await api.listApproved({ eventId, sort, offset, limit: PAGE_SIZE });
      setItems((prev) => (offset === 0 ? res.items : [...prev, ...res.items]));
      setHasMore(res.hasMore);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(filter, sort, 0);
  }, [filter, sort, load]);

  const openForm = useCallback(() => setFormOpen(true), []);
  const closeForm = useCallback(() => setFormOpen(false), []);

  const counts = stats?.perEvent ?? {};
  // Event aktif (atau yang sudah punya testimoni), yang punya testimoni di depan.
  const shownEvents = events
    .filter((e) => e.is_active || (counts[e.id] ?? 0) > 0)
    .sort((a, b) => Number((counts[b.id] ?? 0) > 0) - Number((counts[a.id] ?? 0) > 0));
  const filterName = events.find((e) => e.id === filter)?.name;

  return (
    <div className="min-h-dvh">
      <DemoBanner>
        {__PREVIEW_DEMO__
          ? "Preview dev: data contoh (meniru prod + tambahan), tersimpan di browser ini saja."
          : <>Mode demo: data hanya tersimpan di browser ini. Isi <code>.env</code> untuk memakai Supabase.</>}
      </DemoBanner>

      <TopBar heroCta={heroCta} onWrite={openForm} />
      <Hero stats={stats} ctaRef={heroCta} onWrite={openForm} />

      <main className="mx-auto max-w-5xl px-4 pt-6 pb-28 sm:px-6 sm:py-10">
        {shownEvents.length > 0 && <EventCarousel events={shownEvents} counts={counts} active={filter} onSelect={setFilter} />}

        <div className="mb-3 flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold tracking-[-0.02em]">Testimoni</h2>
          {filter ? (
            <button
              onClick={() => setFilter(null)}
              className="inline-flex max-w-full items-center gap-1.5 rounded-full bg-ink py-1 pr-2 pl-3 text-sm font-medium text-white transition hover:bg-brand-600"
              aria-label={`Hapus filter ${filterName ?? ""}`}
            >
              <span className="truncate">{filterName}</span>
              <CloseIcon className="h-3.5 w-3.5 shrink-0" />
            </button>
          ) : (
            <span className="text-sm text-ink/50">Semua event{stats && stats.total > 0 ? ` · ${stats.total} ulasan` : ""}</span>
          )}
          <label className="ml-auto flex items-center gap-1.5 text-sm text-ink/50">
            Urutkan
            <span className="relative">
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value as Sort)}
                className="cursor-pointer appearance-none rounded-full border border-ink/10 bg-white py-1.5 pr-8 pl-3 text-sm font-medium text-ink hover:border-ink/30 focus:border-ink focus:outline-none"
              >
                {SORTS.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
              </select>
              <ChevronIcon dir="down" className="pointer-events-none absolute top-1/2 right-2.5 h-3.5 w-3.5 -translate-y-1/2 text-ink/50" />
            </span>
          </label>
        </div>

        {error && (
          <div className="card p-6 text-center">
            <p className="text-red-700">{error}</p>
            <button className="btn-ghost mt-4" onClick={() => load(filter, sort, 0)}>Coba lagi</button>
          </div>
        )}

        {!error && !loading && items.length === 0 && (sort === "photo" ? (
          <div className="card px-6 py-10 text-center">
            <p className="font-semibold">Belum ada testimoni berfoto{filterName ? ` untuk ${filterName}` : ""}.</p>
            <button className="btn-ghost mt-4" onClick={() => setSort("newest")}>Lihat semua testimoni</button>
          </div>
        ) : (
          <EmptyState filtered={!!filter} onWrite={openForm} onShowAll={() => setFilter(null)} />
        ))}

        <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
          {items.map((f) => <FeedbackCard key={f.id} f={f} />)}
          {loading && items.length === 0 && Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="card mb-4 h-44 break-inside-avoid animate-pulse bg-ink/5" />
          ))}
        </div>

        {hasMore && (
          <div className="mt-8 text-center">
            <button className="btn-ghost" disabled={loading} onClick={() => load(filter, sort, items.length)}>
              {loading ? "Memuat…" : "Muat lagi"}
            </button>
          </div>
        )}
      </main>

      <footer className="border-t border-ink/10 py-8 text-center text-sm text-ink/50">
        © {new Date().getFullYear()} {BRAND}
      </footer>

      {/* HP: tombol "Tulis Feedback" selalu terjangkau di bawah. */}
      {!formOpen && (
        <button className="btn-primary fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 py-3.5 text-base shadow-[0_10px_30px_-8px_rgba(0,1,22,.5)] sm:hidden" onClick={openForm}>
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
