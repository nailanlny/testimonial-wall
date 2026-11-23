import { useState, type ReactNode } from "react";
import { eventLabel, formatDate } from "../lib/format";
import type { Feedback } from "../lib/types";
import { Lightbox } from "./Modal";
import { Stars } from "./Stars";

export function FeedbackCard({ f, footer }: { f: Feedback; footer?: ReactNode }) {
  const [zoom, setZoom] = useState(false);
  const ev = eventLabel(f);
  return (
    <article className="card flex flex-col overflow-hidden">
      {f.photo_url && (
        <button onClick={() => setZoom(true)} className="group block aspect-[4/3] overflow-hidden bg-stone-100" aria-label={`Perbesar foto dari ${f.name}`}>
          <img src={f.photo_url} alt={`Foto dari ${f.name}`} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.03]" />
        </button>
      )}
      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start gap-3">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-100 font-bold text-brand-700" aria-hidden="true">
            {f.name.trim().charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{f.name}</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
              <Stars value={f.rating} />
              <time dateTime={f.created_at} className="text-xs text-stone-500">{formatDate(f.created_at)}</time>
            </div>
          </div>
        </div>
        {ev && (
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z" />
            </svg>
            {ev}
          </span>
        )}
        <p className="text-[15px] leading-relaxed break-words whitespace-pre-line text-stone-700">{f.message}</p>
        {footer && <div className="mt-auto pt-2">{footer}</div>}
      </div>
      {zoom && f.photo_url && <Lightbox src={f.photo_url} alt={`Foto dari ${f.name}`} onClose={() => setZoom(false)} />}
    </article>
  );
}
