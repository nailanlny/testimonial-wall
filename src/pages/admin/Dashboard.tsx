import { useCallback, useEffect, useMemo, useState } from "react";
import { EventCombobox } from "../../components/EventCombobox";
import { useToast } from "../../components/Toast";
import { api } from "../../lib/api";
import { errorMessage } from "../../lib/format";
import type { EventItem, Feedback } from "../../lib/types";
import { EventManager } from "./EventManager";
import { ModerationRow } from "./ModerationRow";

type Tab = "pending" | "approved" | "events";
const byNewest = (a: Feedback, b: Feedback) => b.created_at.localeCompare(a.created_at);

export function Dashboard() {
  const [tab, setTab] = useState<Tab>("pending");
  const [events, setEvents] = useState<EventItem[]>([]);
  const [pending, setPending] = useState<Feedback[] | null>(null);
  const [approved, setApproved] = useState<Feedback[] | null>(null);
  const [error, setError] = useState("");
  const toast = useToast();

  const loadEvents = useCallback(() => api.listEvents().then(setEvents).catch(() => {}), []);
  const loadLists = useCallback(async () => {
    setError("");
    try {
      const [p, a] = await Promise.all([api.listByStatus("pending"), api.listByStatus("approved")]);
      setPending(p);
      setApproved(a);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    loadEvents();
    loadLists();
  }, [loadEvents, loadLists]);

  // --- helper daftar (optimistic update) ---
  const take = (set: typeof setPending, id: string) => set((l) => l?.filter((x) => x.id !== id) ?? l);
  const put = (set: typeof setPending, f: Feedback) => set((l) => (l ? [...l.filter((x) => x.id !== f.id), f].sort(byNewest) : l));
  const fail = (e: unknown) => toast.show(errorMessage(e), { tone: "error" });

  async function approve(f: Feedback, eventId: string | null) {
    const ev = events.find((e) => e.id === eventId);
    const next: Feedback = {
      ...f, status: "approved", event_id: eventId, event_name: ev?.name ?? null, event_cover: ev?.cover_url ?? null,
      event_other: eventId ? null : f.event_other,
    };
    try {
      await api.setStatus(f.id, "approved", eventId);
    } catch (e) {
      return fail(e);
    }
    take(setPending, f.id);
    put(setApproved, next);
    toast.show(`Testimoni ${f.name} ditampilkan`, {
      onUndo: () => {
        take(setApproved, f.id);
        put(setPending, f);
        api.setStatus(f.id, "pending").catch(fail);
      },
    });
  }

  async function hide(f: Feedback) {
    try {
      await api.setStatus(f.id, "pending");
    } catch (e) {
      return fail(e);
    }
    take(setApproved, f.id);
    put(setPending, { ...f, status: "pending" });
    toast.show(`Testimoni ${f.name} disembunyikan`, {
      onUndo: () => {
        take(setPending, f.id);
        put(setApproved, f);
        api.setStatus(f.id, "approved").catch(fail);
      },
    });
  }

  /** Hapus ditunda sampai toast habis, supaya "Urungkan" benar-benar membatalkan. */
  function remove(f: Feedback) {
    const set = f.status === "pending" ? setPending : setApproved;
    take(set, f.id);
    toast.show(`Testimoni ${f.name} dihapus`, {
      onUndo: () => put(set, f),
      onCommit: () => api.deleteFeedback(f).catch((e) => { put(set, f); fail(e); }),
    });
  }

  async function createEvent(name: string) {
    const ev = await api.createEvent(name).catch((e) => { fail(e); throw e; });
    await loadEvents();
    toast.show(`Event "${ev.name}" dibuat`);
    return ev.id;
  }

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "pending", label: "Pending", count: pending?.length },
    { id: "approved", label: "Tampil", count: approved?.length },
    { id: "events", label: "Event", count: events.length },
  ];

  return (
    <>
      <div className="sticky top-0 z-20 -mx-4 mb-5 bg-paper/85 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6">
        <div role="tablist" className="inline-flex rounded-full border border-ink/10 bg-white p-1">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition ${tab === t.id ? "bg-ink text-white" : "text-ink/60 hover:text-ink"}`}
            >
              {t.label}
              {t.count !== undefined && (
                <span className={`rounded-full px-1.5 text-xs ${tab === t.id ? "bg-white/20" : t.id === "pending" && t.count > 0 ? "bg-amber-100 text-amber-900" : "bg-ink/5"}`}>
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="card p-6 text-center text-red-700">
          {error} <button className="font-semibold underline" onClick={loadLists}>Coba lagi</button>
        </p>
      )}

      {!error && tab === "pending" && (
        <List
          items={pending}
          empty="Tidak ada testimoni yang menunggu dicek."
          render={(f) => (
            <ModerationRow key={f.id} f={f} events={events} onApprove={(id) => approve(f, id)} onDelete={() => remove(f)} onCreateEvent={createEvent} />
          )}
        />
      )}
      {!error && tab === "approved" && (
        <ApprovedList items={approved} events={events} render={(f) => (
          <ModerationRow key={f.id} f={f} events={events} onHide={() => hide(f)} onDelete={() => remove(f)} />
        )} />
      )}
      {tab === "events" && <EventManager events={events} reload={loadEvents} />}

      {toast.node}
    </>
  );
}

function List({ items, empty, render }: { items: Feedback[] | null; empty: string; render: (f: Feedback) => React.ReactNode }) {
  if (!items) return <p className="text-ink/50">Memuat…</p>;
  if (!items.length) return <p className="card p-10 text-center text-ink/50">{empty}</p>;
  return <ul className="space-y-3">{items.map(render)}</ul>;
}

const RATINGS = [
  { id: "all", label: "Semua" },
  { id: "5", label: "★ 5" },
  { id: "4", label: "★ 4" },
  { id: "low", label: "★ ≤3" },
] as const;

/** Tab Tampil: cari (nama, isi, username) + filter event & rating. */
function ApprovedList({ items, events, render }: { items: Feedback[] | null; events: EventItem[]; render: (f: Feedback) => React.ReactNode }) {
  const [q, setQ] = useState("");
  const [eventId, setEventId] = useState("");
  const [rating, setRating] = useState<(typeof RATINGS)[number]["id"]>("all");

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return (items ?? []).filter((f) =>
      (!t || [f.name, f.message, f.social_handle ?? "", f.event_other ?? ""].some((s) => s.toLowerCase().includes(t))) &&
      (!eventId || f.event_id === eventId) &&
      (rating === "all" || (rating === "low" ? f.rating <= 3 : f.rating === Number(rating))),
    );
  }, [items, q, eventId, rating]);

  const filtering = !!q.trim() || !!eventId || rating !== "all";

  return (
    <>
      <div className="mb-4 grid gap-2 sm:grid-cols-[1fr_16rem_auto]">
        <div className="relative">
          <svg viewBox="0 0 24 24" className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-ink/40" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4-4" />
          </svg>
          <input className="input py-2 pl-10 text-sm" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari nama, isi, atau username" aria-label="Cari testimoni" />
        </div>
        <EventCombobox id="filter-event" events={events} value={eventId} onChange={(v) => setEventId(v)} allowOther={false} placeholder="Semua event" compact />
        <div className="flex rounded-full border border-ink/10 bg-white p-1" role="radiogroup" aria-label="Filter rating">
          {RATINGS.map((r) => (
            <button
              key={r.id}
              role="radio"
              aria-checked={rating === r.id}
              onClick={() => setRating(r.id)}
              className={`rounded-full px-3 py-1 text-sm whitespace-nowrap transition ${rating === r.id ? "bg-ink text-white" : "text-ink/60 hover:text-ink"}`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
      {filtering && items && (
        <p className="mb-3 text-sm text-ink/50">
          {shown.length} dari {items.length} testimoni{" "}
          <button className="font-semibold text-ink underline underline-offset-2" onClick={() => { setQ(""); setEventId(""); setRating("all"); }}>Reset filter</button>
        </p>
      )}
      <List items={items ? shown : null} empty={filtering ? "Tidak ada testimoni yang cocok dengan filter." : "Belum ada testimoni yang tampil."} render={render} />
    </>
  );
}
