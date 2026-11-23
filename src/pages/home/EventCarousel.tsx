import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronIcon } from "../../components/icons";
import type { EventItem } from "../../lib/types";

/**
 * Daftar event berupa carousel cover 4:5. Geser (swipe/trackpad) atau tombol ‹ › (desktop);
 * tombol nonaktif di ujung, tepi memudar kalau masih ada kartu. Klik event = filter, klik lagi = semua.
 */
export function EventCarousel({ events, counts, active, onSelect }: {
  events: EventItem[];
  counts: Record<string, number>;
  active: string | null;
  onSelect: (id: string | null) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [edge, setEdge] = useState({ start: true, end: true });

  const update = useCallback(() => {
    const el = ref.current;
    if (el) setEdge({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [update, events.length]);

  const go = (dir: 1 | -1) => ref.current?.scrollBy({ left: dir * ref.current.clientWidth * 0.85, behavior: "smooth" });
  const scrollable = !(edge.start && edge.end);

  return (
    <section aria-labelledby="ev-title" className="mb-10">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 id="ev-title" className="text-lg font-semibold tracking-[-0.02em]">Event #testithriftbynda</h2>
          <p className="text-sm text-ink/50">{events.length} event</p>
        </div>
        {scrollable && (
          <div className="hidden gap-2 sm:flex">
            <ArrowButton dir="left" disabled={edge.start} onClick={() => go(-1)} />
            <ArrowButton dir="right" disabled={edge.end} onClick={() => go(1)} />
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
          {events.map((e) => (
            <CoverTile key={e.id} ev={e} count={counts[e.id] ?? 0} active={active === e.id} onClick={() => onSelect(active === e.id ? null : e.id)} />
          ))}
        </div>
        <Fade side="left" visible={!edge.start} />
        <Fade side="right" visible={!edge.end} />
      </div>
    </section>
  );
}

function ArrowButton({ dir, disabled, onClick }: { dir: "left" | "right"; disabled: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={dir === "left" ? "Event sebelumnya" : "Event berikutnya"}
      className="grid h-10 w-10 place-items-center rounded-full border border-ink/15 bg-white text-ink transition hover:border-ink hover:bg-ink hover:text-white disabled:pointer-events-none disabled:opacity-30"
    >
      <ChevronIcon dir={dir} />
    </button>
  );
}

function Fade({ side, visible }: { side: "left" | "right"; visible: boolean }) {
  const pos = side === "left" ? "left-0 w-10 bg-gradient-to-r" : "right-0 w-14 bg-gradient-to-l";
  return <div aria-hidden="true" className={`pointer-events-none absolute inset-y-0 ${pos} from-paper to-transparent transition-opacity ${visible ? "opacity-100" : "opacity-0"}`} />;
}

/** Kartu event: cover 4:5 (seperti post Instagram), nama & jumlah ulasan di bawah supaya teks poster tidak tertimpa. */
function CoverTile({ ev, count, active, onClick }: { ev: EventItem; count: number; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-pressed={active} role="listitem" className="group w-32 shrink-0 snap-start text-left sm:w-40">
      <div className={`relative aspect-[4/5] overflow-hidden rounded-2xl bg-ink transition ${active ? "ring-2 ring-ink ring-offset-2 ring-offset-paper" : "opacity-90 group-hover:opacity-100"}`}>
        {ev.cover_url ? (
          <img src={ev.cover_url} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover transition duration-300 group-hover:scale-105" />
        ) : (
          <div className="absolute inset-0 grid place-items-center bg-gradient-to-br from-brand-600 to-brand-900 text-4xl font-semibold text-white/80">
            {ev.name.charAt(0).toUpperCase()}
          </div>
        )}
      </div>
      <p className={`mt-2 line-clamp-1 text-sm leading-tight ${active ? "font-semibold text-ink" : "font-medium text-ink/80"}`}>{ev.name}</p>
      <p className="text-xs text-ink/50">{count > 0 ? `${count} ulasan` : "Belum ada ulasan"}</p>
    </button>
  );
}
