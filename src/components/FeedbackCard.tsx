import { useState, type ReactNode } from "react";
import { eventLabel, formatDate } from "../lib/format";
import type { Feedback } from "../lib/types";
import { SourceBadge, SourceIcon, isSource, profileUrl } from "../lib/sources";
import { Lightbox } from "./Modal";
import { Stars } from "./Stars";

export function FeedbackCard({ f, footer }: { f: Feedback; footer?: ReactNode }) {
  const [zoom, setZoom] = useState(false);
  const ev = eventLabel(f);
  return (
    <article className="card mb-4 flex break-inside-avoid flex-col overflow-hidden">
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
            <div className="flex min-w-0 items-baseline gap-2">
              <p className="truncate font-semibold">{f.name}</p>
              {f.social_handle && f.social_platform && isSource(f.social_platform) && (
                <a
                  href={profileUrl(f.social_platform, f.social_handle) ?? undefined}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                  className="inline-flex min-w-0 items-center gap-1 text-xs text-ink/50 hover:text-ink"
                >
                  <SourceIcon source={f.social_platform} className="h-3 w-3 shrink-0" />
                  <span className="truncate">@{f.social_handle}</span>
                </a>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1">
              <Stars value={f.rating} />
              <time dateTime={f.created_at} className="text-xs text-stone-500">{formatDate(f.created_at)}</time>
            </div>
          </div>
        </div>
        {(ev || f.source) && (
        <div className="flex flex-wrap items-center gap-1.5">
        {ev && (
          <span className={`inline-flex w-fit items-center gap-1.5 rounded-full bg-brand-50 py-1 pr-2.5 text-xs font-semibold text-brand-700 ${f.event_cover ? "pl-1" : "pl-2.5"}`}>
            {f.event_cover ? (
              <img src={f.event_cover} alt="" className="h-5 w-5 rounded-full object-cover" />
            ) : (
              <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z" />
              </svg>
            )}
            {ev}
          </span>
        )}
        <SourceBadge source={f.source} />
        </div>
        )}
        <p className="text-[15px] leading-relaxed break-words whitespace-pre-line text-stone-700">{f.message}</p>
        {footer && <div className="mt-auto pt-2">{footer}</div>}
      </div>
      {zoom && f.photo_url && <Lightbox src={f.photo_url} alt={`Foto dari ${f.name}`} onClose={() => setZoom(false)} />}
    </article>
  );
}
