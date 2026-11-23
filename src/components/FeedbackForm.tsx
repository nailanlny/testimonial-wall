import { useEffect, useState, type FormEvent } from "react";
import { api } from "../lib/api";
import { errorMessage } from "../lib/format";
import { checkPhoto, compressPhoto, RAW_MAX_MB } from "../lib/photo";
import { HANDLE_PLATFORMS, HANDLE_RE, SOURCES, SOURCE_INFO, SourceIcon, type HandlePlatform, type Source } from "../lib/sources";
import type { EventItem } from "../lib/types";
import { EventCombobox, OTHER } from "./EventCombobox";
import { StarInput } from "./Stars";

const MAX_MSG = 500;
const COOLDOWN_KEY = "thriftbynda-last-submit";
const COOLDOWN_MS = 60_000;

type Errors = Partial<Record<"name" | "handle" | "rating" | "message" | "photo" | "form", string>>;

export function FeedbackForm({ events, onDone }: { events: EventItem[]; onDone: () => void }) {
  const [name, setName] = useState("");
  const [rating, setRating] = useState(0);
  const [message, setMessage] = useState("");
  const [eventSel, setEventSel] = useState("");
  const [eventOther, setEventOther] = useState("");
  const [eventDetail, setEventDetail] = useState("");
  const [source, setSource] = useState<Source | null>(null);
  const [platform, setPlatform] = useState<HandlePlatform>("x");
  const [handle, setHandle] = useState("");
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [honeypot, setHoneypot] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState<"" | "compress" | "send">("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (!photo) return setPreview(null);
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const active = events.filter((e) => e.is_active);

  function pickPhoto(file: File | undefined) {
    setErrors((e) => ({ ...e, photo: undefined }));
    if (!file) return;
    try {
      checkPhoto(file);
      setPhoto(file);
    } catch (err) {
      setPhoto(null);
      setErrors((e) => ({ ...e, photo: errorMessage(err) }));
    }
  }

  function validate(): Errors {
    const e: Errors = {};
    if (!name.trim()) e.name = "Nama wajib diisi.";
    const h = handle.trim().replace(/^@/, "");
    if (h && !HANDLE_RE.test(h)) e.handle = "Username hanya huruf, angka, titik, atau garis bawah (maks 30).";
    if (rating < 1) e.rating = "Pilih rating 1 sampai 5 bintang.";
    if (!message.trim()) e.message = "Ceritakan pengalamanmu dulu, ya.";
    else if (message.length > MAX_MSG) e.message = `Maksimal ${MAX_MSG} karakter.`;
    return e;
  }

  async function submit(ev: FormEvent) {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return;
    if (honeypot) return setSent(true); // bot: pura-pura berhasil

    try {
      const last = Number(localStorage.getItem(COOLDOWN_KEY) ?? 0);
      if (Date.now() - last < COOLDOWN_MS) {
        return setErrors({ form: "Kamu baru saja mengirim feedback. Tunggu sebentar sebelum mengirim lagi." });
      }
    } catch {
      /* storage diblokir: lewati */
    }

    try {
      let blob: Blob | null = null;
      if (photo) {
        setBusy("compress");
        blob = await compressPhoto(photo);
      }
      setBusy("send");
      await api.submitFeedback(
        {
          name: name.trim(),
          rating,
          message: message.trim(),
          event_id: eventSel && eventSel !== OTHER ? eventSel : null,
          event_other: eventSel === OTHER ? eventOther.trim() || null : null,
          event_detail: eventDetail.trim() || null,
          source,
          social_platform: handle.trim() ? platform : null,
          social_handle: handle.trim().replace(/^@/, "") || null,
        },
        blob,
      );
      try {
        localStorage.setItem(COOLDOWN_KEY, String(Date.now()));
      } catch {
        /* abaikan */
      }
      setSent(true);
    } catch (err) {
      setErrors({ form: errorMessage(err) });
    } finally {
      setBusy("");
    }
  }

  if (sent) {
    return (
      <div className="py-8 text-center">
        <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-full bg-brand-100 text-brand-700">
          <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </div>
        <p className="text-lg font-bold">Terima kasih! Feedback kamu akan tampil setelah dicek.</p>
        <button className="btn-primary mt-6" onClick={onDone}>Tutup</button>
      </div>
    );
  }

  const err = (k: keyof Errors) =>
    errors[k] ? <p className="mt-1.5 text-sm text-red-600" role="alert">{errors[k]}</p> : null;

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <div>
        <label htmlFor="fb-name" className="label">Nama <span className="text-red-600">*</span></label>
        <input id="fb-name" className="input" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} autoComplete="name" placeholder="Nama atau nama panggilan" aria-invalid={!!errors.name} />
        {err("name")}
      </div>

      <div>
        <label htmlFor="fb-handle" className="label">Username sosmed <span className="font-normal text-stone-500">(opsional, tampil di testimoni)</span></label>
        <div className="flex gap-2">
          <div className="flex shrink-0 rounded-xl border border-ink/15 bg-white p-1" role="radiogroup" aria-label="Platform">
            {HANDLE_PLATFORMS.map((p) => (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={platform === p}
                aria-label={SOURCE_INFO[p].label}
                title={SOURCE_INFO[p].label}
                onClick={() => setPlatform(p)}
                className={`grid h-9 w-9 place-items-center rounded-lg transition ${platform === p ? "bg-ink text-white" : "text-ink/60 hover:text-ink"}`}
              >
                <SourceIcon source={p} className="h-4 w-4" />
              </button>
            ))}
          </div>
          <div className="relative min-w-0 flex-1">
            <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-ink/40">@</span>
            <input id="fb-handle" className="input pl-8" value={handle} onChange={(e) => setHandle(e.target.value.replace(/\s/g, ""))} maxLength={31} autoComplete="off" autoCapitalize="none" placeholder="username" aria-invalid={!!errors.handle} />
          </div>
        </div>
        {err("handle")}
      </div>

      <div>
        <span className="label">Rating <span className="text-red-600">*</span></span>
        <StarInput value={rating} onChange={(n) => { setRating(n); setErrors((e) => ({ ...e, rating: undefined })); }} invalid={!!errors.rating} />
        {err("rating")}
      </div>

      <div>
        <label htmlFor="fb-event" className="label">Tiket untuk <span className="font-normal text-stone-500">(opsional)</span></label>
        <EventCombobox events={active} value={eventSel} otherText={eventOther} onChange={(v, t) => { setEventSel(v); setEventOther(t); }} />
        {eventSel === OTHER && (
          <input className="input mt-2" value={eventOther} onChange={(e) => setEventOther(e.target.value)} maxLength={80} placeholder="Tulis nama artis / event" aria-label="Nama artis atau event lainnya" />
        )}
        {eventSel && (
          <input className="input mt-2" value={eventDetail} onChange={(e) => setEventDetail(e.target.value)} maxLength={80} placeholder="Detail, mis. Jakarta 2026 (opsional)" aria-label="Detail event" />
        )}
      </div>

      <fieldset>
        <legend className="label">Tahu thriftbynda dari mana? <span className="font-normal text-stone-500">(opsional)</span></legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {SOURCES.map((s) => {
            const on = source === s;
            return (
              <button
                key={s}
                type="button"
                aria-pressed={on}
                onClick={() => setSource(on ? null : s)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm font-medium transition ${
                  on ? "border-brand-600 bg-brand-50 text-brand-800 ring-1 ring-brand-600" : "border-stone-200 text-stone-700 hover:border-brand-300"
                }`}
              >
                <SourceIcon source={s} className="h-4 w-4 shrink-0" />
                <span className="truncate">{SOURCE_INFO[s].label}</span>
              </button>
            );
          })}
        </div>
      </fieldset>

      <div>
        <label htmlFor="fb-msg" className="label">Feedback <span className="text-red-600">*</span></label>
        <textarea id="fb-msg" className="input min-h-32 resize-y" value={message} onChange={(e) => setMessage(e.target.value.slice(0, MAX_MSG))} placeholder="Ceritakan pengalamanmu pakai jasa thriftbynda" aria-invalid={!!errors.message} />
        <div className="mt-1 flex justify-between gap-2">
          <span>{err("message")}</span>
          <span className={`shrink-0 text-xs ${message.length >= MAX_MSG ? "text-red-600" : "text-stone-400"}`}>{message.length}/{MAX_MSG}</span>
        </div>
      </div>

      <div>
        <span className="label">Foto <span className="font-normal text-stone-500">(opsional, JPG/PNG, maks {RAW_MAX_MB} MB)</span></span>
        {preview ? (
          <div className="relative w-fit">
            <img src={preview} alt="Pratinjau foto" className="h-32 w-32 rounded-xl object-cover" />
            <button type="button" onClick={() => setPhoto(null)} className="absolute -top-2 -right-2 rounded-full bg-ink px-2 py-0.5 text-xs font-semibold text-white" aria-label="Hapus foto">Hapus</button>
          </div>
        ) : (
          <label className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed border-stone-300 px-4 py-6 text-center text-sm text-stone-500 hover:border-brand-400 hover:bg-brand-50">
            <svg viewBox="0 0 24 24" className="h-7 w-7 text-brand-500" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="10" r="1.6" /><path d="M21 16l-5-5-8 8" />
            </svg>
            <span className="font-semibold text-brand-700">Pilih foto</span>
            <span>Foto akan dikecilkan otomatis sebelum dikirim</span>
            <input type="file" accept="image/jpeg,image/png" className="sr-only" onChange={(e) => { pickPhoto(e.target.files?.[0]); e.target.value = ""; }} />
          </label>
        )}
        {err("photo")}
      </div>

      {/* Honeypot: tidak terlihat oleh manusia, biasanya diisi bot */}
      <div className="hidden" aria-hidden="true">
        <label>Website<input tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} /></label>
      </div>

      {errors.form && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{errors.form}</p>}

      <button type="submit" className="btn-primary w-full py-3 text-base" disabled={!!busy}>
        {busy === "compress" ? "Mengecilkan foto…" : busy === "send" ? "Mengirim…" : "Kirim Feedback"}
      </button>
    </form>
  );
}
