import type { Ref } from "react";
import { ArrowRightIcon } from "../../components/icons";
import { Stars } from "../../components/Stars";
import { INFO, TAGLINE } from "../../lib/brand";
import { formatRating } from "../../lib/format";
import type { Stats } from "../../lib/types";

/** Header halaman: tagline, chip info, rating rata-rata, dan tombol besar "Tulis Feedback" (desktop). */
export function Hero({ stats, ctaRef, onWrite }: { stats: Stats | null; ctaRef: Ref<HTMLButtonElement>; onWrite: () => void }) {
  return (
    // -mt-16/pt-16: top bar transparan menumpang di atas latar putih header (tanpa pita).
    <header className="-mt-16 border-b border-ink/10 bg-white pt-16">
      <div className="mx-auto grid max-w-5xl gap-6 px-4 pt-4 pb-7 sm:px-6 sm:pt-6 sm:pb-9 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <h1 className="max-w-2xl text-3xl leading-[1.1] font-semibold tracking-[-0.03em] sm:text-[2.75rem]">{TAGLINE}</h1>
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
          <button ref={ctaRef} className="btn-primary hidden px-6 py-3 text-base sm:inline-flex" onClick={onWrite}>
            Tulis Feedback
            <ArrowRightIcon />
          </button>
        </div>
      </div>
    </header>
  );
}
