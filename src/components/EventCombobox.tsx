import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { EventItem } from "../lib/types";

export const OTHER = "__other__";

/**
 * Pilih event dengan pencarian (combobox). Ketik untuk menyaring; kalau tidak ketemu,
 * bisa langsung "Pakai <teks>" sebagai event lainnya.
 */
export function EventCombobox({ events, value, otherText = "", onChange, allowOther = true, placeholder = "Cari artis / event", id: inputId = "fb-event", compact = false }: {
  events: EventItem[];
  value: string; // "" | event id | OTHER
  otherText?: string;
  onChange: (value: string, otherText: string) => void;
  /** false = hanya boleh memilih event yang ada (dipakai di admin). */
  allowOther?: boolean;
  placeholder?: string;
  id?: string;
  compact?: boolean;
}) {
  const id = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hi, setHi] = useState(0);

  const selected = events.find((e) => e.id === value) ?? null;
  const label = selected ? selected.name : value === OTHER ? otherText : "";

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? events.filter((e) => e.name.toLowerCase().includes(t)) : events;
  }, [events, q]);

  // Opsi: event hasil saring, lalu "Pakai <q>" (kalau ada teks) atau "Lainnya".
  const typed = q.trim();
  const options: { key: string; kind: "event" | "custom" | "other"; ev?: EventItem }[] = [
    ...list.map((ev) => ({ key: ev.id, kind: "event" as const, ev })),
    ...(allowOther ? [typed ? { key: "custom", kind: "custom" as const } : { key: "other", kind: "other" as const }] : []),
  ];

  useEffect(() => setHi(0), [q, open]);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  useEffect(() => {
    if (open) document.getElementById(`${id}-opt-${hi}`)?.scrollIntoView({ block: "nearest" });
  }, [hi, open, id]);

  function pick(i: number) {
    const o = options[i];
    if (!o) return;
    if (o.kind === "event") onChange(o.ev!.id, "");
    else if (o.kind === "custom") onChange(OTHER, typed.slice(0, 80));
    else onChange(OTHER, "");
    setQ("");
    setOpen(false);
  }

  function onKey(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); setOpen(true); setHi((h) => Math.min(h + 1, options.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setHi((h) => Math.max(h - 1, 0)); }
    else if (e.key === "Enter" && open) { e.preventDefault(); pick(hi); }
    else if (e.key === "Escape") { setOpen(false); setQ(""); }
  }

  return (
    <div ref={wrap} className="relative">
      <div className="relative">
        <svg viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink/40" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4-4" />
        </svg>
        <input
          ref={input}
          id={inputId}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-activedescendant={open ? `${id}-opt-${hi}` : undefined}
          aria-autocomplete="list"
          autoComplete="off"
          className={`input pr-10 pl-10 ${compact ? "py-2 text-sm" : ""}`}
          placeholder={label || placeholder}
          value={open ? q : label}
          onFocus={() => setOpen(true)}
          onClick={() => setOpen(true)}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onKeyDown={onKey}
        />
        {value ? (
          <button
            type="button"
            aria-label="Hapus pilihan event"
            onClick={() => { onChange("", ""); setQ(""); input.current?.focus(); }}
            className="absolute top-1/2 right-2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-full text-ink/50 hover:bg-ink/5 hover:text-ink"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        ) : (
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 text-ink/40" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
        )}
      </div>

      {open && (
        <ul id={`${id}-list`} role="listbox" className="absolute inset-x-0 top-full z-20 mt-1.5 max-h-64 overflow-y-auto rounded-2xl border border-ink/10 bg-white p-1.5 shadow-[0_12px_32px_-12px_rgba(0,1,22,.25)]">
          {options.map((o, i) => (
            <li
              key={o.key}
              id={`${id}-opt-${i}`}
              role="option"
              aria-selected={o.kind === "event" ? o.ev!.id === value : value === OTHER}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => pick(i)}
              onMouseEnter={() => setHi(i)}
              className={`flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-sm ${i === hi ? "bg-ink/5" : ""}`}
            >
              {o.kind === "event" ? (
                <>
                  <span className="min-w-0 flex-1 leading-snug">{o.ev!.name}{o.ev!.is_active ? "" : <span className="text-ink/40"> (nonaktif)</span>}</span>
                  {o.ev!.id === value && <span className="text-ink" aria-hidden="true">✓</span>}
                </>
              ) : (
                <>
                  <span className="min-w-0 flex-1 leading-snug">
                    {o.kind === "custom" ? (
                      <>Pakai "<b className="font-semibold">{typed}</b>"<span className="block text-xs text-ink/50">Event belum ada di daftar</span></>
                    ) : (
                      <>Lainnya…<span className="block text-xs text-ink/50">Tulis sendiri nama artis / event</span></>
                    )}
                  </span>
                </>
              )}
            </li>
          ))}
          {list.length === 0 && typed && (
            <li className="px-2 pt-1 pb-0.5 text-xs text-ink/40" aria-hidden="true">Tidak ada event yang cocok.</li>
          )}
        </ul>
      )}
    </div>
  );
}
