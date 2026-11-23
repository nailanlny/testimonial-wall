// Ping harian (Vercel Cron) supaya project Supabase paket gratis tidak di-pause karena sepi.
// Hanya membaca 1 baris event; tidak mengubah data.
export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const url = process.env.VITE_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return Response.json({ ok: false, error: "env Supabase belum diisi" }, { status: 500 });

  const res = await fetch(`${url}/rest/v1/events?select=id&limit=1`, { headers: { apikey: key, Authorization: `Bearer ${key}` } });
  return Response.json({ ok: res.ok, status: res.status, at: new Date().toISOString() }, { status: res.ok ? 200 : 502 });
}
