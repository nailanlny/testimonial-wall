import { createClient, type PostgrestError } from "@supabase/supabase-js";
import { UserError, type Api, type EventItem, type Feedback } from "./types";

const BUCKET = "feedback-photos";
const SELECT =
  "id,name,rating,message,photo_url,event_id,event_other,event_detail,source,social_platform,social_handle,status,created_at,event:events(name,cover_url)";

type Row = Omit<Feedback, "event_name" | "event_cover"> & { event: { name: string; cover_url: string | null } | null };

function toFeedback(r: Row): Feedback {
  const { event, ...rest } = r;
  return { ...rest, event_name: event?.name ?? null, event_cover: event?.cover_url ?? null };
}

function fail(error: PostgrestError | Error | null, fallback = "Terjadi kesalahan. Coba lagi."): never {
  const code = (error as PostgrestError | null)?.code;
  if (code === "23503") throw new UserError("Event ini sudah dipakai di feedback. Nonaktifkan saja, jangan dihapus.");
  if (code === "23505") throw new UserError("Nama event sudah ada.");
  console.error(error);
  throw new UserError(fallback);
}

export function createSupabaseApi(url: string, key: string): Api {
  const sb = createClient(url, key);

  const pathOf = (url: string | null) => {
    const p = url?.split(`/${BUCKET}/`)[1];
    return p ? decodeURIComponent(p) : null;
  };

  return {
    mode: "supabase",

    async listApproved({ eventId, sort, offset, limit }) {
      let q = sb.from("feedback").select(SELECT).eq("status", "approved");
      if (eventId) q = q.eq("event_id", eventId);
      if (sort === "photo") q = q.not("photo_url", "is", null);
      if (sort === "rating") q = q.order("rating", { ascending: false });
      q = q.order("created_at", { ascending: false }).range(offset, offset + limit); // ambil 1 lebih untuk tahu masih ada atau tidak
      const { data, error } = await q;
      if (error) fail(error, "Gagal memuat feedback.");
      const rows = (data as unknown as Row[]).map(toFeedback);
      return { items: rows.slice(0, limit), hasMore: rows.length > limit };
    },

    async stats() {
      const { data, error } = await sb.rpc("feedback_stats");
      if (error) fail(error, "Gagal memuat ringkasan.");
      const d = data as { total: number; average: number; per_event: { event_id: string; count: number }[] };
      return {
        total: Number(d.total),
        average: Number(d.average),
        perEvent: Object.fromEntries(d.per_event.map((p) => [p.event_id, Number(p.count)])),
      };
    },

    async listEvents() {
      const { data, error } = await sb
        .from("events")
        .select("id,name,is_active,sort_order,cover_url")
        .order("sort_order")
        .order("name");
      if (error) fail(error, "Gagal memuat daftar event.");
      return data as EventItem[];
    },

    async submitFeedback(input, photo) {
      let photo_url: string | null = null;
      if (photo) {
        const path = `public/${crypto.randomUUID()}.jpg`;
        const up = await sb.storage.from(BUCKET).upload(path, photo, { contentType: "image/jpeg", upsert: false });
        if (up.error) fail(up.error, "Gagal mengunggah foto. Coba lagi atau kirim tanpa foto.");
        photo_url = sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      }
      // Tanpa .select(): pengunjung memang tidak boleh membaca baris 'pending'.
      const { error } = await sb.from("feedback").insert({ ...input, photo_url });
      if (error) fail(error, "Gagal mengirim feedback. Coba lagi.");
    },

    async getUserEmail() {
      const { data } = await sb.auth.getSession();
      return data.session?.user.email ?? null;
    },

    onAuthChange(cb) {
      const { data } = sb.auth.onAuthStateChange(() => cb());
      return () => data.subscription.unsubscribe();
    },

    async signIn(email, password) {
      const { error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw new UserError("Email atau password salah.");
    },

    async signOut() {
      await sb.auth.signOut();
    },

    async isAdmin() {
      const { data, error } = await sb.rpc("is_admin");
      if (error) fail(error);
      return data === true;
    },

    async listByStatus(status) {
      const { data, error } = await sb
        .from("feedback")
        .select(SELECT)
        .eq("status", status)
        .order("created_at", { ascending: false })
        .limit(500);
      if (error) fail(error, "Gagal memuat feedback.");
      return (data as unknown as Row[]).map(toFeedback);
    },

    async setStatus(id, status, eventId) {
      const patch: Record<string, unknown> = { status };
      if (eventId !== undefined) {
        patch.event_id = eventId;
        if (eventId) patch.event_other = null;
      }
      const { error } = await sb.from("feedback").update(patch).eq("id", id);
      if (error) fail(error, "Gagal menyimpan.");
    },

    async deleteFeedback(f) {
      const { error } = await sb.from("feedback").delete().eq("id", f.id);
      if (error) fail(error, "Gagal menghapus.");
      const path = pathOf(f.photo_url);
      if (path) {
        const rm = await sb.storage.from(BUCKET).remove([path]);
        if (rm.error) console.warn("Foto tidak terhapus:", rm.error);
      }
    },

    async createEvent(name) {
      const { data: last } = await sb.from("events").select("sort_order").order("sort_order", { ascending: false }).limit(1);
      const sort_order = ((last?.[0]?.sort_order as number | undefined) ?? 0) + 10;
      const { data, error } = await sb
        .from("events")
        .insert({ name: name.trim(), sort_order })
        .select("id,name,is_active,sort_order,cover_url")
        .single();
      if (error) fail(error, "Gagal menambah event.");
      return data as EventItem;
    },

    async updateEvent(id, patch) {
      const p = { ...patch, ...(patch.name !== undefined ? { name: patch.name.trim() } : {}) };
      const { error } = await sb.from("events").update(p).eq("id", id);
      if (error) fail(error, "Gagal menyimpan event.");
    },

    async deleteEvent(id) {
      const { data } = await sb.from("events").select("cover_url").eq("id", id).maybeSingle();
      const { error } = await sb.from("events").delete().eq("id", id);
      if (error) fail(error, "Gagal menghapus event.");
      const old = pathOf((data?.cover_url as string | null) ?? null);
      if (old) await sb.storage.from(BUCKET).remove([old]);
    },

    async setEventCover(ev, cover) {
      let cover_url: string | null = null;
      if (cover) {
        const path = `covers/${crypto.randomUUID()}.jpg`;
        const up = await sb.storage.from(BUCKET).upload(path, cover, { contentType: "image/jpeg", upsert: false });
        if (up.error) fail(up.error, "Gagal mengunggah cover.");
        cover_url = sb.storage.from(BUCKET).getPublicUrl(path).data.publicUrl;
      }
      const { error } = await sb.from("events").update({ cover_url }).eq("id", ev.id);
      if (error) fail(error, "Gagal menyimpan cover.");
      const old = pathOf(ev.cover_url);
      if (old) await sb.storage.from(BUCKET).remove([old]);
    },
  };
}
