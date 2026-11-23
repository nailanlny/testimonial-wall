// Mode demo: dipakai saat .env belum diisi. Data disimpan di localStorage browser ini saja,
// supaya tampilan dan alur (kirim -> approve -> tampil) bisa dicoba di localhost tanpa Supabase.
import { UserError, type Api, type EventItem, type Feedback } from "./types";

const KEY = "thriftbynda-demo-v6";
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

/** Poster contoh 4:5 bergaya cover IG thriftbynda: pill #testithriftbynda + judul besar kapital di kiri bawah. */
function poster(lines: string[], from: string, to: string) {
  const lh = 104;
  const y0 = 1000 - 70 - (lines.length - 1) * lh;
  const text = lines
    .map((l, i) => `<text x="60" y="${y0 + i * lh}" font-family="Montserrat,Arial,sans-serif" font-weight="600" font-size="96" fill="#fff">${l}</text>`)
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 800 1000"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient><radialGradient id="r" cx=".7" cy=".3" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><rect width="800" height="1000" fill="url(#g)"/><rect width="800" height="1000" fill="url(#r)"/><rect x="60" y="60" width="212" height="44" rx="22" fill="#000" fill-opacity=".35" stroke="#fff" stroke-opacity=".35"/><text x="166" y="89" text-anchor="middle" font-family="Arial,sans-serif" font-size="20" fill="#fff">#testithriftbynda</text>${text}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

// Data demo = cerminan event prod (cover asli di public/demo) + event & testimoni contoh supaya tampilan terlihat penuh.
function seed(): Db {
  const ev = (name: string, sort_order: number, cover_url: string | null): EventItem => ({ id: uid(), name, is_active: true, sort_order, cover_url });
  const events: EventItem[] = [
    // Cerminan prod (23 Nov 2026)
    ev("The Weeknd Jakarta 2026", 10, "/demo/the-weeknd-jakarta-2026.svg"),
    ev("JNJM Fanmeeting Jakarta 2026", 20, "/demo/jnjm-fanmeeting-jakarta-2026.svg"),
    ev("The Dream Show #4 Jakarta 2025", 30, "/demo/the-dream-show-4-jakarta-2025.svg"),
    ev("G-Dragon Jakarta 2025", 40, "/demo/g-dragon-jakarta-2025.svg"),
    // Contoh tambahan
    ev("Coldplay Jakarta 2026", 50, poster(["COLDPLAY", "IN", "JAKARTA", "2026"], "#0d1b3e", "#3a6ea5")),
    ev("SEVENTEEN Jakarta 2026", 60, poster(["SEVENTEEN", "IN", "JAKARTA", "2026"], "#2b1d3a", "#c48aa8")),
    ev("Bruno Mars Jakarta 2025", 70, poster(["BRUNO", "MARS IN", "JAKARTA", "2025"], "#3a0f0f", "#b4553a")),
    ev("ENHYPEN Fate Jakarta 2025", 80, poster(["ENHYPEN", "FATE IN", "JAKARTA", "2025"], "#111111", "#6b2a2a")),
    ev("IU H.E.R. Jakarta 2025", 90, poster(["IU H.E.R.", "IN", "JAKARTA", "2025"], "#3b2a1d", "#d9a066")),
    ev("TREASURE Reboot Jakarta 2025", 100, poster(["TREASURE", "REBOOT", "JAKARTA", "2025"], "#0f2a2a", "#3fa39b")),
    ev("Taylor Swift Singapore 2024", 110, poster(["TAYLOR", "SWIFT", "SINGAPORE", "2024"], "#2a1430", "#e7a1c4")),
    ev("NCT 127 Neo City Jakarta 2024", 120, poster(["NCT 127", "NEO CITY", "JAKARTA", "2024"], "#0b2016", "#5fbf6f")),
    ev("Olivia Rodrigo Guts Jakarta 2024", 130, poster(["OLIVIA", "RODRIGO", "JAKARTA", "2024"], "#2a0f3a", "#8e5cc8")),
    ev("Day6 Forever Young Jakarta 2025", 140, null),
  ];
  const by = (prefix: string) => events.find((e) => e.name.startsWith(prefix))!;
  let n = 0;
  const f = (
    name: string, rating: number, message: string, e: EventItem | null, source: string | null, ago: number,
    opts: { detail?: string; other?: string; status?: Feedback["status"]; photo?: [string, string, string]; handle?: [string, string] } = {},
  ): Feedback => ({
    id: uid(), name, rating, message, event_id: e?.id ?? null, event_name: null, event_cover: null,
    event_other: opts.other ?? null, event_detail: opts.detail ?? null, source, status: opts.status ?? "approved",
    social_platform: opts.handle?.[0] ?? null, social_handle: opts.handle?.[1] ?? null,
    created_at: daysAgo(ago + n++ * 0.01),
    photo_url: opts.photo ? demoImage(opts.photo[0], opts.photo[1], opts.photo[2], 800, 600) : null,
  });
  return {
    events,
    feedback: [
      f("Rara", 5, "Dapet CAT 1 padahal war-nya brutal banget. Adminnya fast response dan update terus sampai e-ticket masuk. Makasih kak!", by("The Weeknd"), "x", 1, { photo: ["Foto e-ticket", "#0b1020", "#5a6b8c"], handle: ["x", "rarasays"] }),
      f("Dinda", 5, "Kedua kalinya pakai jasa ini dan tetap amanah. Proses transparan, bukti pembayaran dikirim jelas.", by("The Weeknd"), "instagram", 2),
      f("Nadia", 5, "JNJM fanmeet akhirnya kesampean! Dibantu dari pilih kursi sampai tukar tiket di venue.", by("JNJM"), "threads", 3, { photo: ["Foto fanmeet", "#2b2b2b", "#d8c4e8"], handle: ["threads", "nadiaa.jpg"] }),
      f("Kevin", 4, "Tiket aman, cuma agak deg-degan nunggu konfirmasi. Overall recommended.", by("The Dream Show"), "x", 5),
      f("Salsa", 5, "TDS4 seru parah, makasih udah dibantuin dari awal sampai akhir!", by("The Dream Show"), "teman", 6, { photo: ["Foto konser", "#0f2a12", "#7fd18a"] }),
      f("Bima", 5, "GD ke Jakarta dan aku dapet floor. Prosesnya cepet banget.", by("G-Dragon"), "tiktok", 8, { handle: ["tiktok", "bimavip"] }),
      f("Citra", 4, "Responnya cepat, harga jasanya wajar. Next pasti order lagi.", by("G-Dragon"), "instagram", 9),
      f("Maya", 5, "Pelayanannya ramah, semua dijelaskan step by step. Coldplay jadi kenyataan!", by("Coldplay"), "x", 11, { photo: ["Foto stadion", "#0d1b3e", "#3a6ea5"] }),
      f("Fajar", 5, "Seventeen day 1, dapet tribun bagus. Thank you thriftbynda!", by("SEVENTEEN"), "whatsapp", 13),
      f("Laras", 5, "Bruno Mars, 24K magic beneran. Admin sabar banget jawab pertanyaanku yang banyak.", by("Bruno Mars"), "instagram", 16, { handle: ["instagram", "laras.hooligans"] }),
      f("Tasya", 4, "Engene happy! Tiket masuk H-3, sempet panik tapi admin update terus.", by("ENHYPEN"), "x", 20),
      f("Ayu", 5, "Konser IU impian dari lama. Proses rapi dan aman, recommended banget.", by("IU"), "threads", 24, { photo: ["Foto venue", "#3b2a1d", "#d9a066"] }),
      f("Reza", 5, "Teume senang. Dibantu sampai cara redeem e-ticket.", by("TREASURE"), "facebook", 30),
      f("Putri", 5, "Nonton Taylor di Singapore lewat thriftbynda, semuanya lancar dari tiket sampai info venue.", by("Taylor Swift"), "x", 45),
      f("Gilang", 4, "NCT 127 aman. Cuma minta diinfoin lebih awal kalau ada perubahan jadwal.", by("NCT 127"), "instagram", 60),
      f("Vina", 5, "Olivia Rodrigo! Seneng banget, jasanya amanah.", by("Olivia"), "lainnya", 75),
      f("Hana", 5, "Pakai jasa ini untuk konser yang belum ada di daftar, tetap aman.", null, "teman", 90, { other: "Laufey Jakarta 2025" }),
      // Menunggu dicek admin
      f("Bagas", 3, "Tiketnya dapet tapi respon agak lama waktu malam.", by("The Weeknd"), "x", 0, { status: "pending" }),
      f("Intan", 5, "Mau kasih review, makasih kak udah bantu war JNJM!", by("JNJM"), "instagram", 0, { status: "pending" }),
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

    async listApproved({ eventId, sort, offset, limit }) {
      await wait();
      const db = load();
      const all = db.feedback
        .filter((f) => f.status === "approved" && (!eventId || f.event_id === eventId) && (sort !== "photo" || !!f.photo_url))
        .sort((a, b) => (sort === "rating" ? b.rating - a.rating : 0) || byNewest(a, b))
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
