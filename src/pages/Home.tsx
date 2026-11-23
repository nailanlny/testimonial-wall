import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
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
  { source: "x", label: "X", handle: "@thriftbynda", href: "https://x.com/thriftbynda" },
  { source: "instagram", label: "Instagram", handle: "@thriftbynda", href: "https://www.instagram.com/thriftbynda" },
  { source: "threads", label: "Threads", handle: "@thriftbynda", href: "https://www.threads.com/@thriftbynda" },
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
  // Top bar: garis bawah muncul setelah scroll; tombol kecil muncul saat tombol besar di header tak terlihat.
  const [scrolled, setScrolled] = useState(false);
  const [heroCtaVisible, setHeroCtaVisible] = useState(true);
  const heroCta = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    const el = heroCta.current;
    const io = el ? new IntersectionObserver(([e]) => setHeroCtaVisible(e.isIntersecting), { rootMargin: "-64px 0px 0px 0px" }) : null;
    if (el && io) io.observe(el);
    return () => {
      window.removeEventListener("scroll", onScroll);
      io?.disconnect();
    };
  }, []);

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
          {__PREVIEW_DEMO__ ? "Preview dev: data contoh (meniru prod + tambahan), tersimpan di browser ini saja." : <>Mode demo: data hanya tersimpan di browser ini. Isi <code>.env</code> untuk memakai Supabase.</>}
        </div>
      )}

      <div
        className={`relative z-30 border-b bg-white/75 sm:sticky sm:top-0 backdrop-blur-md transition-colors supports-[backdrop-filter]:bg-white/65 ${
          scrolled ? "border-ink/10" : "border-transparent"
        }`}
      >
        <div className="mx-auto grid h-16 max-w-5xl grid-cols-[1fr_auto] items-center gap-4 px-4 sm:grid-cols-[1fr_auto_1fr] sm:px-6">
          <a href="#" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="justify-self-start text-lg font-bold tracking-tight">
            {BRAND}
          </a>
          <nav aria-label="Media sosial" className="flex items-center gap-1.5">
            {SOCIALS.map((s) => (
              <a
                key={s.source}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${s.label} ${s.handle}`}
                title={`${s.label} ${s.handle}`}
                className="grid h-9 w-9 place-items-center rounded-full border border-ink/10 bg-white/60 text-ink transition hover:border-ink hover:bg-ink hover:text-white"
              >
                <SourceIcon source={s.source} className="h-4 w-4" />
              </a>
            ))}
          </nav>
          <div className="hidden justify-self-end sm:block">
            <button
              className={`btn-primary px-4 py-2 transition-all duration-300 ${heroCtaVisible ? "pointer-events-none translate-y-1 opacity-0" : "opacity-100"}`}
              tabIndex={heroCtaVisible ? -1 : 0}
              aria-hidden={heroCtaVisible}
              onClick={() => setFormOpen(true)}
            >
              Tulis Feedback
            </button>
          </div>
        </div>
      </div>

      <header className="border-b border-ink/10 bg-white">
        <div className="mx-auto max-w-5xl px-4 pt-4 pb-7 sm:px-6 sm:pt-6 sm:pb-9">
          <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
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
              <button ref={heroCta} className="btn-primary hidden px-6 py-3 text-base sm:inline-flex" onClick={() => setFormOpen(true)}>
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
          <div className="lg:hidden">
          <EventCarousel count={chips.length}>
            <CoverTile active={filter === null} onClick={() => setFilter(null)} label="Semua" count={stats?.total} cover={null} />
            {chips.map((e) => (
              <CoverTile key={e.id} active={filter === e.id} onClick={() => setFilter(e.id)} label={e.name} count={stats?.perEvent[e.id] ?? 0} cover={e.cover_url} />
            ))}
          </EventCarousel>
          </div>
        )}

        <div className={chips.length > 0 ? "lg:grid lg:grid-cols-[232px_minmax(0,1fr)] lg:items-start lg:gap-8" : ""}>
          {chips.length > 0 && (
            <EventSidebar
              chips={chips}
              total={stats?.total}
              perEvent={stats?.perEvent ?? {}}
              filter={filter}
              onPick={setFilter}
            />
          )}
          <div className="min-w-0">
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
          <div className="card px-6 py-12 text-center sm:py-16">
            <div className="mx-auto mb-6 grid h-20 w-20 place-items-center rounded-full border border-ink/10 bg-paper">
              <svg viewBox="0 0 24 24" className="h-9 w-9 text-ink" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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
                <p className="mx-auto mt-2 max-w-md text-stone-500">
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

        <div className={`columns-1 gap-4 sm:columns-2 ${chips.length > 0 ? "lg:columns-2" : "lg:columns-3"}`}>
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
          </div>
        </div>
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

/** Sidebar event (desktop): daftar vertikal menempel saat scroll, thumbnail 4:5 kecil, kotak cari kalau event banyak. */
function EventSidebar({ chips, total, perEvent, filter, onPick }: {
  chips: EventItem[]; total?: number; perEvent: Record<string, number>; filter: string | null; onPick: (id: string | null) => void;
}) {
  const [q, setQ] = useState("");
  const shown = q.trim() ? chips.filter((e) => e.name.toLowerCase().includes(q.trim().toLowerCase())) : chips;

  const row = (id: string | null, label: string, count: number | undefined, cover: string | null) => {
    const active = filter === id;
    return (
      <li key={id ?? "all"}>
        <button
          onClick={() => onPick(id)}
          aria-pressed={active}
          className={`flex w-full items-center gap-3 rounded-xl p-1.5 pr-2.5 text-left transition ${active ? "bg-ink text-white" : "hover:bg-ink/5"}`}
        >
          <span className="relative h-11 w-9 shrink-0 overflow-hidden rounded-lg bg-ink">
            {cover ? (
              <img src={cover} alt="" loading="lazy" className="h-full w-full object-cover" />
            ) : (
              <span className="grid h-full w-full place-items-center bg-gradient-to-br from-brand-600 to-brand-900 text-sm font-semibold text-white/80">
                {id === null ? "★" : label.charAt(0).toUpperCase()}
              </span>
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span className="line-clamp-2 block text-sm leading-snug font-medium">{label}</span>
            <span className={`block text-xs ${active ? "text-white/60" : "text-ink/50"}`}>
              {count ? `${count} ulasan` : "Belum ada ulasan"}
            </span>
          </span>
        </button>
      </li>
    );
  };

  return (
    <aside aria-labelledby="ev-side" className="sticky top-20 hidden max-h-[calc(100dvh-6rem)] flex-col rounded-3xl border border-ink/10 bg-white p-3 lg:flex">
      <div className="flex items-baseline justify-between px-1.5 pt-1 pb-2">
        <h2 id="ev-side" className="font-semibold tracking-[-0.02em]">Event</h2>
        <span className="text-xs text-ink/50">{chips.length}</span>
      </div>
      {chips.length > 8 && (
        <div className="relative mb-2">
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink/40" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4-4" />
          </svg>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari event"
            aria-label="Cari event"
            className="w-full rounded-full border border-ink/10 bg-paper py-2 pr-3 pl-9 text-sm placeholder:text-ink/40 focus:border-ink focus:outline-none"
          />
        </div>
      )}
      <ul className="-mx-1 flex-1 space-y-0.5 overflow-y-auto px-1 [scrollbar-width:thin]">
        {!q.trim() && row(null, "Semua", total, null)}
        {shown.map((e) => row(e.id, e.name, perEvent[e.id] ?? 0, e.cover_url))}
        {shown.length === 0 && <li className="px-2 py-4 text-center text-sm text-ink/50">Tidak ada event "{q}"</li>}
      </ul>
    </aside>
  );
}

/** Carousel event: geser (swipe/trackpad) atau tombol ‹ ›; tombol nonaktif di ujung, tepi memudar kalau masih ada kartu. */
function EventCarousel({ count, children }: { count: number; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    setEdge({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [update, count]);

  const go = (dir: 1 | -1) => {
    const el = ref.current;
    if (el) el.scrollBy({ left: dir * el.clientWidth * 0.85, behavior: "smooth" });
  };

  const arrow = (dir: 1 | -1, disabled: boolean) => (
    <button
      type="button"
      onClick={() => go(dir)}
      disabled={disabled}
      aria-label={dir < 0 ? "Event sebelumnya" : "Event berikutnya"}
      className="grid h-10 w-10 place-items-center rounded-full border border-ink/15 bg-white text-ink transition hover:border-ink hover:bg-ink hover:text-white disabled:pointer-events-none disabled:opacity-30"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={dir < 0 ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"} />
      </svg>
    </button>
  );

  const scrollable = !(edge.start && edge.end);

  return (
    <section aria-labelledby="ev-title" className="mb-10">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 id="ev-title" className="text-lg font-semibold tracking-[-0.02em]">Event #testithriftbynda</h2>
          <p className="text-sm text-ink/50">{count} event</p>
        </div>
        {scrollable && (
          <div className="hidden gap-2 sm:flex">
            {arrow(-1, edge.start)}
            {arrow(1, edge.end)}
          </div>
        )}
      </div>
      <div className="relative -mx-4 sm:mx-0">
        <div
          ref={ref}
          onScroll={update}
          role="list"
          className="flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto px-4 pt-1 pb-2 [scrollbar-width:none] sm:scroll-px-1.5 sm:gap-4 sm:px-1.5 [&::-webkit-scrollbar]:hidden"
        >
          {children}
        </div>
        <div aria-hidden="true" className={`pointer-events-none absolute inset-y-0 left-0 w-10 bg-gradient-to-r from-paper to-transparent transition-opacity ${edge.start ? "opacity-0" : "opacity-100"}`} />
        <div aria-hidden="true" className={`pointer-events-none absolute inset-y-0 right-0 w-14 bg-gradient-to-l from-paper to-transparent transition-opacity ${edge.end ? "opacity-0" : "opacity-100"}`} />
      </div>
    </section>
  );
}

/** Kartu event: cover 4:5 (seperti post Instagram) dengan nama & jumlah ulasan di bawahnya, supaya teks poster tidak tertimpa. */
function CoverTile({ active, onClick, label, count, cover }: {
  active: boolean; onClick: () => void; label: string; count?: number; cover: string | null;
}) {
  return (
    <button onClick={onClick} aria-pressed={active} role="listitem" className="group w-32 shrink-0 snap-start text-left sm:w-40">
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
