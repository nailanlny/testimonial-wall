import { useState } from "react";
import { EventCombobox } from "../../components/EventCombobox";
import { Lightbox } from "../../components/Modal";
import { Stars } from "../../components/Stars";
import { formatDate } from "../../lib/format";
import { SourceBadge, SourceIcon, isSource, profileUrl } from "../../lib/sources";
import type { EventItem, Feedback } from "../../lib/types";

/** Satu testimoni dalam daftar moderasi: foto kecil, isi, lalu aksi di kanan (di HP turun ke bawah). */
export function ModerationRow({ f, events, onApprove, onHide, onDelete, onCreateEvent }: {
  f: Feedback;
  events: EventItem[];
  onApprove?: (eventId: string | null) => Promise<void>;
  onHide?: () => void;
  onDelete: () => void;
  onCreateEvent?: (name: string) => Promise<string>;
}) {
  const pending = f.status === "pending";
  const [eventId, setEventId] = useState(f.event_id ?? "");
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState(false);

  const otherIsNew = !!f.event_other && !events.some((e) => e.name.toLowerCase() === f.event_other!.toLowerCase());

  async function guard(fn: () => Promise<unknown>) {
    setBusy(true);
    try {
      await fn();
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="card flex flex-col gap-4 p-4 sm:flex-row sm:p-5">
      {f.photo_url && (
        <button onClick={() => setZoom(true)} className="h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-ink/5 sm:h-24 sm:w-24" aria-label={`Perbesar foto dari ${f.name}`}>
          <img src={f.photo_url} alt="" loading="lazy" className="h-full w-full object-cover" />
        </button>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <p className="font-semibold">{f.name}</p>
          {f.social_handle && f.social_platform && isSource(f.social_platform) && (
            <a href={profileUrl(f.social_platform, f.social_handle) ?? undefined} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-xs text-ink/50 hover:text-ink">
              <SourceIcon source={f.social_platform} className="h-3 w-3" />@{f.social_handle}
            </a>
          )}
          <span className="text-xs text-ink/40">{formatDate(f.created_at)}</span>
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <Stars value={f.rating} />
          <SourceBadge source={f.source} />
          {!pending && f.event_name && <span className="rounded-full bg-ink/5 px-2 py-0.5 text-[11px] font-semibold text-ink/70">{f.event_name}</span>}
          {f.event_detail && <span className="text-xs text-ink/50">· {f.event_detail}</span>}
        </div>
        <p className="mt-2 text-[15px] leading-relaxed break-words whitespace-pre-line text-ink/80">{f.message}</p>

        {f.event_other && (
          <p className="mt-3 flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 px-3 py-2 text-sm text-amber-900">
            <span>Pelanggan menulis event: <strong>{f.event_other}</strong></span>
            {pending && otherIsNew && onCreateEvent && (
              <button
                className="rounded-full bg-amber-900 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-950 disabled:opacity-60"
                disabled={busy}
                onClick={() => guard(async () => setEventId(await onCreateEvent(f.event_other!)))}
              >
                + Jadikan event
              </button>
            )}
          </p>
        )}
      </div>

      <div className={`flex shrink-0 flex-col gap-2 ${pending ? "sm:w-60" : "sm:self-center"}`}>
        {pending ? (
          <>
            <EventCombobox
              id={`ev-${f.id}`}
              events={events}
              value={eventId}
              onChange={(v) => setEventId(v)}
              allowOther={false}
              placeholder="Pilih event (opsional)"
              compact
            />
            <div className="flex gap-2">
              <button className="btn-primary flex-1 py-2" disabled={busy} onClick={() => onApprove && guard(() => onApprove(eventId || null))}>Approve</button>
              <button className="btn-danger py-2" disabled={busy} onClick={onDelete}>Hapus</button>
            </div>
          </>
        ) : (
          <div className="flex gap-2">
            <button className="btn-ghost flex-1 px-4 py-1.5 sm:flex-none" disabled={busy} onClick={onHide}>Sembunyikan</button>
            <button className="btn-danger flex-1 px-4 py-1.5 sm:flex-none" disabled={busy} onClick={onDelete}>Hapus</button>
          </div>
        )}
      </div>

      {zoom && f.photo_url && <Lightbox src={f.photo_url} alt={`Foto dari ${f.name}`} onClose={() => setZoom(false)} />}
    </li>
  );
}
