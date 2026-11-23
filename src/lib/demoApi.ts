// Mode demo: dipakai saat .env belum diisi. Data disimpan di localStorage browser ini saja,
// supaya tampilan dan alur (kirim -> approve -> tampil) bisa dicoba di localhost tanpa Supabase.
import { UserError, type Api, type EventItem, type Feedback } from "./types";

const KEY = "thriftbynda-demo-v4";
const SESSION_KEY = "thriftbynda-demo-session";

interface Db {
  events: EventItem[];
  feedback: Feedback[];
}

const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));
const uid = () => crypto.randomUUID();
// Gambar contoh (SVG) untuk mode demo, supaya tampilan cover & foto testimoni bisa dilihat.
function demoImage(text: string, from: string, to: string, w = 600, h = 600) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><text x="50%" y="54%" font-family="Arial,sans-serif" font-weight="700" font-size="${Math.round(h / 6)}" fill="#fff" fill-opacity=".9" text-anchor="middle">${text}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const daysAgo = (d: number) => new Date(Date.now() - d * 86400000).toISOString();

function seed(): Db {
  const events: EventItem[] = [
    { id: uid(), name: "EXO", is_active: true, sort_order: 10, cover_url: demoImage("EXO", "#3b3b58", "#9a8fc9", 600, 750) },
    { id: uid(), name: "NCT 127", is_active: true, sort_order: 20, cover_url: demoImage("NCT 127", "#1f3d2b", "#7fd18a", 600, 750) },
    { id: uid(), name: "NCT DREAM", is_active: true, sort_order: 30, cover_url: null },
    { id: uid(), name: "Taylor Swift", is_active: true, sort_order: 40, cover_url: demoImage("TS", "#5b2140", "#e7a1c4", 600, 750) },
    { id: uid(), name: "The Weeknd", is_active: true, sort_order: 50, cover_url: demoImage("WEEKND", "#0b1020", "#5a6b8c", 600, 750) },
  ];
  const [exo, nct127, dream, taylor] = events;
  const f = (
    name: string, rating: number, message: string, ev: EventItem | null, detail: string | null,
    status: Feedback["status"], ago: number, other: string | null = null, source: string | null = null,
  ): Feedback => ({
    id: uid(), name, rating, message, photo_url: null, event_id: ev?.id ?? null, event_name: null, event_cover: null,
    event_other: other, event_detail: detail, source, status, created_at: daysAgo(ago),
  });
  const withPhoto = (fb: Feedback, label: string, from: string, to: string): Feedback => ({
    ...fb, photo_url: demoImage(label, from, to, 800, 600),
  });
  return {
    events,
    feedback: [
      withPhoto(f("Rara", 5, "Dapet kursi CAT 1 padahal war-nya brutal banget. Adminnya fast response dan update terus sampai e-ticket masuk. Makasih kak!", dream, "Jakarta 2026", "approved", 1, null, "instagram"), "Foto e-ticket", "#7c2f69", "#dda4d2"),
      f("Dinda", 5, "Kedua kalinya pakai jasa ini dan tetap amanah. Proses transparan, bukti pembayaran dikirim jelas.", taylor, "Singapore", "approved", 3, null, "x"),
      f("Kevin", 4, "Tiket aman, cuma agak deg-degan nunggu konfirmasi. Overall recommended.", nct127, null, "approved", 6, null, "threads"),
      withPhoto(f("Salsa", 5, "Ga nyangka bisa nonton EXO lagi. Terima kasih sudah bantu dari awal sampai akhir!", exo, "Jakarta", "approved", 12, null, "teman"), "Foto konser", "#3b3b58", "#9a8fc9"),
      f("Maya", 5, "Pelayanannya ramah, semua dijelaskan step by step.", null, null, "pending", 0, "SEVENTEEN"),
      f("Bagas", 3, "Tiketnya dapet tapi respon agak lama waktu malam.", dream, null, "pending", 0),
    ],
  };
}

function load(): Db {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Db;
  } catch {
    /* storage tidak tersedia */
  }
  const db = seed();
  save(db);
  return db;
}

function save(db: Db) {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* penuh / diblokir: data hanya bertahan di memori */
  }
}

function withName(db: Db, f: Feedback): Feedback {
  const ev = db.events.find((e) => e.id === f.event_id);
  return { ...f, event_name: ev?.name ?? null, event_cover: ev?.cover_url ?? null };
}

const byNewest = (a: Feedback, b: Feedback) => b.created_at.localeCompare(a.created_at);

function blobToDataUrl(b: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(r.result as string);
    r.onerror = () => reject(r.error);
    r.readAsDataURL(b);
  });
}

const listeners = new Set<() => void>();
function getSession(): string | null {
  try {
    return sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function createDemoApi(): Api {
  return {
    mode: "demo",

    async listApproved({ eventId, offset, limit }) {
      await wait();
      const db = load();
      const all = db.feedback
        .filter((f) => f.status === "approved" && (!eventId || f.event_id === eventId))
        .sort(byNewest)
        .map((f) => withName(db, f));
      return { items: all.slice(offset, offset + limit), hasMore: all.length > offset + limit };
    },

    async stats() {
      const db = load();
      const ok = db.feedback.filter((f) => f.status === "approved");
      const perEvent: Record<string, number> = {};
      for (const f of ok) if (f.event_id) perEvent[f.event_id] = (perEvent[f.event_id] ?? 0) + 1;
      const avg = ok.length ? ok.reduce((s, f) => s + f.rating, 0) / ok.length : 0;
      return { total: ok.length, average: Math.round(avg * 10) / 10, perEvent };
    },

    async listEvents() {
      return [...load().events].sort((a, b) => a.sort_order - b.sort_order || a.name.localeCompare(b.name));
    },

    async submitFeedback(input, photo) {
      await wait(600);
      const db = load();
      const photo_url = photo ? await blobToDataUrl(photo) : null;
      db.feedback.push({
        ...input,
        name: input.name.trim(),
        message: input.message.trim(),
        id: uid(),
        photo_url,
        event_name: null,
        event_cover: null,
        status: "pending",
        created_at: new Date().toISOString(),
      });
      save(db);
    },

    async getUserEmail() {
      return getSession();
    },

    onAuthChange(cb) {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },

    async signIn(email, password) {
      await wait();
      if (!email.trim() || !password) throw new UserError("Isi email dan password.");
      try {
        sessionStorage.setItem(SESSION_KEY, email.trim());
      } catch {
        /* abaikan */
      }
      listeners.forEach((l) => l());
    },

    async signOut() {
      try {
        sessionStorage.removeItem(SESSION_KEY);
      } catch {
        /* abaikan */
      }
      listeners.forEach((l) => l());
    },

    async isAdmin() {
      return getSession() !== null;
    },

    async listByStatus(status) {
      await wait();
      const db = load();
      return db.feedback.filter((f) => f.status === status).sort(byNewest).map((f) => withName(db, f));
    },

    async setStatus(id, status, eventId) {
      await wait();
      const db = load();
      const f = db.feedback.find((x) => x.id === id);
      if (!f) throw new UserError("Feedback tidak ditemukan.");
      f.status = status;
      if (eventId !== undefined) {
        f.event_id = eventId;
        if (eventId) f.event_other = null;
      }
      save(db);
    },

    async deleteFeedback(target) {
      await wait();
      const db = load();
      db.feedback = db.feedback.filter((f) => f.id !== target.id);
      save(db);
    },

    async createEvent(name) {
      await wait();
      const db = load();
      const n = name.trim();
      if (!n) throw new UserError("Nama event wajib diisi.");
      if (db.events.some((e) => e.name.toLowerCase() === n.toLowerCase())) throw new UserError("Nama event sudah ada.");
      const ev: EventItem = {
        id: uid(), name: n, is_active: true, cover_url: null,
        sort_order: Math.max(0, ...db.events.map((e) => e.sort_order)) + 10,
      };
      db.events.push(ev);
      save(db);
      return ev;
    },

    async updateEvent(id, patch) {
      await wait();
      const db = load();
      const ev = db.events.find((e) => e.id === id);
      if (!ev) throw new UserError("Event tidak ditemukan.");
      if (patch.name !== undefined) {
        const n = patch.name.trim();
        if (!n) throw new UserError("Nama event wajib diisi.");
        if (db.events.some((e) => e.id !== id && e.name.toLowerCase() === n.toLowerCase()))
          throw new UserError("Nama event sudah ada.");
        patch = { ...patch, name: n };
      }
      Object.assign(ev, patch);
      save(db);
    },

    async deleteEvent(id) {
      await wait();
      const db = load();
      if (db.feedback.some((f) => f.event_id === id))
        throw new UserError("Event ini sudah dipakai di feedback. Nonaktifkan saja, jangan dihapus.");
      db.events = db.events.filter((e) => e.id !== id);
      save(db);
    },

    async setEventCover(target, cover) {
      await wait();
      const db = load();
      const ev = db.events.find((e) => e.id === target.id);
      if (!ev) throw new UserError("Event tidak ditemukan.");
      ev.cover_url = cover ? await blobToDataUrl(cover) : null;
      save(db);
    },
  };
}

export function resetDemo() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* abaikan */
  }
}
