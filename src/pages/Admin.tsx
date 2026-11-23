import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { FeedbackCard } from "../components/FeedbackCard";
import { api } from "../lib/api";
import { resetDemo } from "../lib/demoApi";
import { errorMessage } from "../lib/format";
import { compressPhoto, cropToAspect } from "../lib/photo";
import type { EventItem, Feedback } from "../lib/types";
import { BRAND } from "./Home";

type Auth = "loading" | "out" | "not-admin" | "admin";
type Tab = "pending" | "approved" | "events";

export default function Admin() {
  const [auth, setAuth] = useState<Auth>("loading");
  const [email, setEmail] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    const e = await api.getUserEmail();
    setEmail(e);
    if (!e) return setAuth("out");
    try {
      setAuth((await api.isAdmin()) ? "admin" : "not-admin");
    } catch {
      setAuth("not-admin");
    }
  }, []);

  useEffect(() => {
    refresh();
    return api.onAuthChange(refresh);
  }, [refresh]);

  useEffect(() => {
    document.title = `Admin - ${BRAND}`;
  }, []);

  return (
    <div className="min-h-dvh">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="font-extrabold text-brand-700">{BRAND} <span className="font-medium text-stone-400">/ admin</span></Link>
          {email && (
            <div className="flex items-center gap-3">
              <span className="hidden text-sm text-stone-500 sm:inline">{email}</span>
              <button className="btn-ghost px-4 py-1.5" onClick={() => api.signOut()}>Keluar</button>
            </div>
          )}
        </div>
      </header>
      {api.mode === "demo" && (
        <div className="bg-amber-100 px-4 py-2 text-center text-xs font-medium text-amber-900">
          Mode demo: login dengan email dan password apa saja.{" "}
          <button className="underline" onClick={() => { resetDemo(); location.reload(); }}>Reset data demo</button>
        </div>
      )}
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        {auth === "loading" && <p className="text-stone-500">Memuat…</p>}
        {auth === "out" && <Login />}
        {auth === "not-admin" && (
          <div className="card mx-auto max-w-sm p-6 text-center">
            <p className="font-semibold">Akun ini bukan admin.</p>
            <button className="btn-ghost mt-4" onClick={() => api.signOut()}>Keluar</button>
          </div>
        )}
        {auth === "admin" && <Dashboard />}
      </main>
    </div>
  );
}

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.signIn(email, password);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="card mx-auto mt-8 max-w-sm space-y-4 p-6">
      <h1 className="text-xl font-bold">Masuk admin</h1>
      <div>
        <label htmlFor="ad-email" className="label">Email</label>
        <input id="ad-email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" required />
      </div>
      <div>
        <label htmlFor="ad-pw" className="label">Password</label>
        <input id="ad-pw" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
      </div>
      {error && <p className="text-sm text-red-600" role="alert">{error}</p>}
      <button className="btn-primary w-full" disabled={busy}>{busy ? "Masuk…" : "Masuk"}</button>
    </form>
  );
}

function Dashboard() {
  const [tab, setTab] = useState<Tab>("pending");
  const [events, setEvents] = useState<EventItem[]>([]);
  const [pendingCount, setPendingCount] = useState<number | null>(null);

  const loadEvents = useCallback(() => api.listEvents().then(setEvents).catch(() => {}), []);
  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const tabs: { id: Tab; label: string }[] = [
    { id: "pending", label: `Pending${pendingCount !== null ? ` (${pendingCount})` : ""}` },
    { id: "approved", label: "Tampil" },
    { id: "events", label: "Event" },
  ];

  return (
    <>
      <div role="tablist" className="mb-6 inline-flex rounded-full border border-stone-200 bg-white p-1">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${tab === t.id ? "bg-brand-700 text-white" : "text-stone-600 hover:text-ink"}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "pending" && <FeedbackList status="pending" events={events} onCount={setPendingCount} onEventsChange={loadEvents} />}
      {tab === "approved" && <FeedbackList status="approved" events={events} onEventsChange={loadEvents} />}
      {tab === "events" && <EventManager events={events} reload={loadEvents} />}
    </>
  );
}

function FeedbackList({ status, events, onCount, onEventsChange }: {
  status: "pending" | "approved";
  events: EventItem[];
  onCount?: (n: number) => void;
  onEventsChange: () => void;
}) {
  const [items, setItems] = useState<Feedback[] | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const list = await api.listByStatus(status);
      setItems(list);
      onCount?.(list.length);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [status, onCount]);

  useEffect(() => {
    load();
  }, [load]);

  const remove = (id: string) =>
    setItems((prev) => {
      const next = prev?.filter((f) => f.id !== id) ?? null;
      if (next) onCount?.(next.length);
      return next;
    });

  if (error) return <p className="text-red-700">{error} <button className="underline" onClick={load}>Coba lagi</button></p>;
  if (!items) return <p className="text-stone-500">Memuat…</p>;
  if (!items.length)
    return <p className="card p-8 text-center text-stone-500">{status === "pending" ? "Tidak ada feedback yang menunggu dicek." : "Belum ada feedback yang tampil."}</p>;

  return (
    <div className="columns-1 gap-4 sm:columns-2 lg:columns-3">
      {items.map((f) => (
        <FeedbackCard
          key={f.id}
          f={f}
          footer={<AdminActions f={f} events={events} onDone={() => remove(f.id)} onEventsChange={onEventsChange} />}
        />
      ))}
    </div>
  );
}

function AdminActions({ f, events, onDone, onEventsChange }: {
  f: Feedback;
  events: EventItem[];
  onDone: () => void;
  onEventsChange: () => void;
}) {
  const [eventId, setEventId] = useState(f.event_id ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function run(fn: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await fn();
      onDone();
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  async function createFromOther() {
    if (!f.event_other) return;
    setBusy(true);
    setError("");
    try {
      const ev = await api.createEvent(f.event_other);
      onEventsChange();
      setEventId(ev.id);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const del = () => {
    if (confirm(`Hapus feedback dari ${f.name}? Tindakan ini tidak bisa dibatalkan.`)) run(() => api.deleteFeedback(f));
  };

  if (f.status === "approved") {
    return (
      <div className="flex flex-wrap gap-2 border-t border-stone-100 pt-3">
        <button className="btn-ghost px-4 py-1.5" disabled={busy} onClick={() => run(() => api.setStatus(f.id, "pending"))}>Sembunyikan</button>
        <button className="btn-danger px-4 py-1.5" disabled={busy} onClick={del}>Hapus</button>
        {error && <p className="w-full text-sm text-red-600">{error}</p>}
      </div>
    );
  }

  return (
    <div className="space-y-3 border-t border-stone-100 pt-3">
      {f.event_other && (
        <p className="text-sm text-stone-600">
          Pelanggan menulis event: <strong>{f.event_other}</strong>{" "}
          {!events.some((e) => e.name.toLowerCase() === f.event_other!.toLowerCase()) && (
            <button className="font-semibold text-brand-700 underline" disabled={busy} onClick={createFromOther}>+ Jadikan event baru</button>
          )}
        </p>
      )}
      <label className="block text-sm">
        <span className="mb-1 block font-semibold">Event</span>
        <select className="input py-2 text-sm" value={eventId} onChange={(e) => setEventId(e.target.value)}>
          <option value="">Tanpa event</option>
          {events.map((e) => <option key={e.id} value={e.id}>{e.name}{e.is_active ? "" : " (nonaktif)"}</option>)}
        </select>
      </label>
      <div className="flex gap-2">
        <button className="btn-primary flex-1 py-2" disabled={busy} onClick={() => run(() => api.setStatus(f.id, "approved", eventId || null))}>Approve</button>
        <button className="btn-danger py-2" disabled={busy} onClick={del}>Hapus</button>
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}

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

function EventManager({ events, reload }: { events: EventItem[]; reload: () => Promise<unknown> }) {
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
