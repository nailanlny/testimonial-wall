import { useState } from "react";
import { eventLabel, formatDate } from "../lib/format";
import { SOURCE_INFO, SourceIcon, isSource } from "../lib/sources";
import type { Feedback } from "../lib/types";
import { Lightbox } from "./Modal";
import { SocialHandle } from "./SocialHandle";
import { Stars } from "./Stars";

/**
 * Kartu testimoni publik. Isi testimoni jadi fokus; rating & tanggal di atas,
 * siapa yang menulis + event di bawah, semuanya monokrom supaya tidak ramai.
 */
export function FeedbackCard({ f }: { f: Feedback }) {
  const [zoom, setZoom] = useState(false);
  const ev = eventLabel(f);
  const source = isSource(f.source) ? f.source : null;

  return (
    <article className="card mb-4 flex break-inside-avoid flex-col gap-4 p-5">
      {f.photo_url && (
        <button onClick={() => setZoom(true)} className="group block aspect-[4/3] overflow-hidden rounded-2xl bg-ink/5" aria-label={`Perbesar foto dari ${f.name}`}>
          <img src={f.photo_url} alt={`Foto dari ${f.name}`} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" />
        </button>
      )}

      <div className="flex items-center justify-between gap-3">
        <Stars value={f.rating} />
        <time dateTime={f.created_at} className="text-xs text-ink/40">{formatDate(f.created_at)}</time>
      </div>

      <p className="text-[15px] leading-relaxed break-words whitespace-pre-line text-ink/85">{f.message}</p>

      <footer className="flex items-end justify-between gap-3 border-t border-ink/5 pt-3.5">
        <div className="min-w-0">
          <div className="flex min-w-0 items-baseline gap-2">
            <p className="truncate text-sm font-semibold">{f.name}</p>
            <SocialHandle platform={f.social_platform} handle={f.social_handle} />
          </div>
          {ev && <p className="mt-0.5 truncate text-xs text-ink/50">{ev}</p>}
        </div>
        {source && (
          <span className="shrink-0 text-ink/30" title={`Tahu thriftbynda dari ${SOURCE_INFO[source].label}`} aria-label={`Tahu dari ${SOURCE_INFO[source].label}`}>
            <SourceIcon source={source} className="h-4 w-4" />
          </span>
        )}
      </footer>

      {zoom && f.photo_url && <Lightbox src={f.photo_url} alt={`Foto dari ${f.name}`} onClose={() => setZoom(false)} />}
    </article>
  );
}
