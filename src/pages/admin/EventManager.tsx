import { useState, type FormEvent } from "react";
import { api } from "../../lib/api";
import { errorMessage } from "../../lib/format";
import { compressPhoto, cropToAspect } from "../../lib/photo";
import type { EventItem } from "../../lib/types";

/** Thumbnail cover + menu kecil: pilih/ganti foto (dipotong 4:5, 800x1000 px) atau hapus cover. */
function CoverPicker({ ev, disabled, onPick, onError }: {
  ev: EventItem; disabled: boolean; onPick: (blob: Blob | null) => void; onError: (msg: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      onPick(await compressPhoto(await cropToAspect(file, 4 / 5, 800), { maxPx: 1000, maxMB: 0.4 }));
    } catch (e) {
      onError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="flex items-center gap-1.5">
      <label className={`relative block h-[70px] w-14 shrink-0 cursor-pointer overflow-hidden rounded-xl bg-brand-100 ${disabled || busy ? "pointer-events-none opacity-60" : ""}`} title={ev.cover_url ? "Ganti cover" : "Pasang cover"}>
        {ev.cover_url ? (
          <img src={ev.cover_url} alt={`Cover ${ev.name}`} className="h-full w-full object-cover" />
        ) : (
          <span className="grid h-full w-full place-items-center text-center text-[10px] leading-tight font-semibold text-brand-700">+ Cover</span>
        )}
        {busy && <span className="absolute inset-0 grid place-items-center bg-white/70 text-[10px]">…</span>}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label={`Cover ${ev.name}`} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      {ev.cover_url && (
        <button className="text-xs text-stone-400 underline hover:text-red-600" disabled={disabled} onClick={() => confirm(`Hapus cover ${ev.name}?`) && onPick(null)}>
          hapus
        </button>
      )}
    </div>
  );
}

export function EventManager({ events, reload }: { events: EventItem[]; reload: () => Promise<unknown> }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await fn();
      await reload();
      return true;
    } catch (e) {
      setError(errorMessage(e));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function add(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    if (await run(() => api.createEvent(name))) setName("");
  }

  async function saveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    if (await run(() => api.updateEvent(editing.id, { name: editing.name }))) setEditing(null);
  }

  function move(i: number, dir: -1 | 1) {
    const a = events[i], b = events[i + dir];
    if (!a || !b) return;
    // Tukar urutan; kalau nilainya sama, beri jarak dulu.
    const [sa, sb] = a.sort_order === b.sort_order ? [b.sort_order + dir, a.sort_order] : [b.sort_order, a.sort_order];
    run(async () => {
      await api.updateEvent(a.id, { sort_order: sa });
      await api.updateEvent(b.id, { sort_order: sb });
    });
  }

  return (
    <div className="max-w-2xl space-y-4">
      <p className="text-sm text-stone-600">
        Daftar artis/event yang bisa dipilih pelanggan di form. Event yang <strong>nonaktif</strong> hilang dari form dan filter,
        tapi testimoni lamanya tetap menampilkan namanya. Event yang sudah dipakai tidak bisa dihapus.
      </p>
      <form onSubmit={add} className="flex gap-2">
        <input className="input" placeholder="Nama artis / event baru, mis. SEVENTEEN" value={name} onChange={(e) => setName(e.target.value)} maxLength={80} aria-label="Nama event baru" />
        <button className="btn-primary shrink-0" disabled={busy || !name.trim()}>Tambah</button>
      </form>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      <ul className="card divide-y divide-stone-100">
        {events.length === 0 && <li className="p-4 text-stone-500">Belum ada event. Tambahkan artis/event pertama di atas, nanti muncul sebagai pilihan di form feedback.</li>}
        {events.map((ev, i) => (
          <li key={ev.id} className="flex flex-wrap items-center gap-2 p-3 sm:flex-nowrap">
            <div className="flex flex-col">
              <button className="px-1 text-stone-400 hover:text-ink disabled:opacity-30" disabled={busy || i === 0} onClick={() => move(i, -1)} aria-label={`Naikkan ${ev.name}`}>▲</button>
              <button className="px-1 text-stone-400 hover:text-ink disabled:opacity-30" disabled={busy || i === events.length - 1} onClick={() => move(i, 1)} aria-label={`Turunkan ${ev.name}`}>▼</button>
            </div>
            <CoverPicker ev={ev} disabled={busy} onPick={(blob) => run(() => api.setEventCover(ev, blob))} onError={setError} />
            {editing?.id === ev.id ? (
              <form onSubmit={saveEdit} className="flex flex-1 gap-2">
                <input className="input py-1.5" value={editing.name} onChange={(e) => setEditing({ id: ev.id, name: e.target.value })} maxLength={80} autoFocus aria-label="Nama event" />
                <button className="btn-primary px-4 py-1.5" disabled={busy}>Simpan</button>
                <button type="button" className="btn-ghost px-4 py-1.5" onClick={() => setEditing(null)}>Batal</button>
              </form>
            ) : (
              <>
                <span className={`flex-1 font-semibold ${ev.is_active ? "" : "text-stone-400 line-through"}`}>{ev.name}</span>
                <div className="flex gap-1.5">
                  <button className="btn-ghost px-3 py-1.5 text-xs" disabled={busy} onClick={() => setEditing({ id: ev.id, name: ev.name })}>Ubah</button>
                  <button className="btn-ghost px-3 py-1.5 text-xs" disabled={busy} onClick={() => run(() => api.updateEvent(ev.id, { is_active: !ev.is_active }))}>
                    {ev.is_active ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                  <button className="btn-danger px-3 py-1.5 text-xs" disabled={busy} onClick={() => confirm(`Hapus event ${ev.name}?`) && run(() => api.deleteEvent(ev.id))}>Hapus</button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
