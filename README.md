# thriftbynda - Testimoni Pelanggan

Website testimoni/feedback untuk jasa ticketing thriftbynda.

- `/` publik: daftar testimoni yang sudah di-approve, filter per artis/event, tombol **Tulis Feedback**.
- `/admin`: login admin, tab **Pending** (Approve/Hapus), **Tampil** (Sembunyikan/Hapus), **Event** (kelola daftar artis).

Stack: Vite + React + TypeScript + Tailwind CSS v4, Supabase (DB, Auth, Storage), deploy ke Vercel.

## Jalankan di lokal

```powershell
npm install
npm run dev
```

Buka http://localhost:5173 dan http://localhost:5173/admin.

Tanpa `.env`, aplikasi berjalan dalam **mode demo**: data contoh disimpan di browser (localStorage),
login admin bisa pakai email/password apa saja. Tombol "Reset data demo" ada di `/admin`.

## Sambungkan ke Supabase

1. Buat project di https://supabase.com.
2. SQL Editor → tempel isi [`supabase/schema.sql`](supabase/schema.sql) → Run.
3. Authentication → Sign In / Providers → matikan **Allow new users to sign up**.
4. Authentication → Users → **Add user** (email + password kamu, centang auto confirm).
5. SQL Editor → jalankan (ganti emailnya):
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'EMAIL_KAMU@contoh.com'
   on conflict do nothing;
   ```
6. Salin `.env.example` menjadi `.env`, isi dari Project Settings → API:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   ```
7. `npm run dev` lagi: banner mode demo hilang.

## Deploy ke Vercel

1. Push repo ke GitHub.
2. Vercel → Add New Project → import repo (framework: Vite, otomatis).
3. Environment Variables: `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`.
4. Deploy. `vercel.json` sudah mengarahkan semua path ke `index.html`, jadi `/admin` aman di-refresh.

## Keamanan (ringkas)

- RLS aktif di semua tabel. Pengunjung hanya bisa INSERT feedback dan membaca yang `approved`.
- Trigger memaksa feedback dari pengunjung berstatus `pending`, event harus aktif, dan foto harus dari bucket sendiri.
- Admin = user yang ada di tabel `admins` (tidak bisa dibaca/ditulis dari browser).
- Bucket `feedback-photos`: publik untuk dibaca, upload hanya ke `public/`, maks 2 MB, jpg/png/webp. Hapus hanya admin.
- Foto dikompres di browser (maks 1280 px, ~0,5 MB) sebelum diunggah; foto mentah diterima sampai 10 MB.
- Anti-spam ringan: honeypot + jeda 60 detik per browser.

## Mengubah tampilan

- Warna utama: `src/index.css` (`--color-brand-*`).
- Nama usaha & tagline: `src/pages/Home.tsx` (`BRAND`, `TAGLINE`).
