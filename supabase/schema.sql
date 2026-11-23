-- thriftbynda-feedback: skema Supabase
-- Jalankan sekali di Supabase > SQL Editor (aman dijalankan ulang).
-- Setelah itu: buat user admin di Authentication > Users, lalu jalankan baris
-- "DAFTARKAN ADMIN" di paling bawah dengan email kamu.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Admin
-- ---------------------------------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;
-- Tidak ada policy: tabel ini tidak bisa dibaca/ditulis dari browser sama sekali.

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Event / artis (dikelola admin)
-- ---------------------------------------------------------------------------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(btrim(name)) between 1 and 80),
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.events add column if not exists cover_url text
  check (cover_url is null or char_length(cover_url) <= 500);
alter table public.events enable row level security;

drop policy if exists "events: semua boleh baca" on public.events;
create policy "events: semua boleh baca" on public.events
  for select to anon, authenticated using (true);

drop policy if exists "events: admin tambah" on public.events;
create policy "events: admin tambah" on public.events
  for insert to authenticated with check (public.is_admin());

drop policy if exists "events: admin ubah" on public.events;
create policy "events: admin ubah" on public.events
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "events: admin hapus" on public.events;
create policy "events: admin hapus" on public.events
  for delete to authenticated using (public.is_admin());

-- ---------------------------------------------------------------------------
-- Feedback
-- ---------------------------------------------------------------------------
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 60),
  rating smallint not null check (rating between 1 and 5),
  message text not null check (char_length(btrim(message)) between 1 and 500),
  photo_url text check (photo_url is null or char_length(photo_url) <= 500),
  -- Event yang dipilih dari daftar. ON DELETE RESTRICT: event yang sudah dipakai tidak bisa dihapus.
  event_id uuid references public.events (id) on delete restrict,
  -- Diisi pelanggan kalau eventnya tidak ada di daftar ("Lainnya").
  event_other text check (event_other is null or char_length(event_other) <= 80),
  -- Detail bebas, mis. "Jakarta 2026".
  event_detail text check (event_detail is null or char_length(event_detail) <= 80),
  status text not null default 'pending' check (status in ('pending', 'approved')),
  created_at timestamptz not null default now()
);
create index if not exists feedback_status_created_idx on public.feedback (status, created_at desc);
create index if not exists feedback_event_idx on public.feedback (event_id);

-- Pengunjung (bukan admin) selalu masuk sebagai 'pending', walau request-nya diakali.
create or replace function public.feedback_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.name := btrim(new.name);
  new.message := btrim(new.message);
  new.event_other := nullif(btrim(coalesce(new.event_other, '')), '');
  new.event_detail := nullif(btrim(coalesce(new.event_detail, '')), '');

  if not public.is_admin() then
    new.status := 'pending';
    new.created_at := now();

    if new.event_id is not null
       and not exists (select 1 from public.events e where e.id = new.event_id and e.is_active) then
      raise exception 'Event tidak tersedia';
    end if;

    -- Foto hanya boleh dari bucket feedback-photos milik proyek ini (nama file acak).
    if new.photo_url is not null
       and new.photo_url !~ '/storage/v1/object/public/feedback-photos/public/[0-9a-f-]{36}\.jpg$' then
      raise exception 'URL foto tidak valid';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists feedback_before_insert on public.feedback;
create trigger feedback_before_insert
  before insert on public.feedback
  for each row execute function public.feedback_before_insert();

alter table public.feedback enable row level security;

-- Anonim (dan siapa pun): hanya INSERT, status dipaksa 'pending' oleh trigger.
drop policy if exists "feedback: kirim" on public.feedback;
create policy "feedback: kirim" on public.feedback
  for insert to anon, authenticated
  with check (status = 'pending' or public.is_admin());

-- Publik hanya melihat yang approved; admin melihat semua.
drop policy if exists "feedback: baca" on public.feedback;
create policy "feedback: baca" on public.feedback
  for select to anon, authenticated
  using (status = 'approved' or public.is_admin());

-- UPDATE/DELETE hanya admin. Anonim tidak punya policy = ditolak.
drop policy if exists "feedback: admin ubah" on public.feedback;
create policy "feedback: admin ubah" on public.feedback
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "feedback: admin hapus" on public.feedback;
create policy "feedback: admin hapus" on public.feedback
  for delete to authenticated using (public.is_admin());

-- Ringkasan untuk header: jumlah, rata-rata, dan jumlah per event (hanya approved).
create or replace function public.feedback_stats()
returns json
language sql
stable
security definer
set search_path = public
as $$
  select json_build_object(
    'total', (select count(*) from public.feedback where status = 'approved'),
    'average', (select coalesce(round(avg(rating)::numeric, 1), 0) from public.feedback where status = 'approved'),
    'per_event', coalesce((
      select json_agg(json_build_object('event_id', event_id, 'count', c))
      from (
        select event_id, count(*) as c
        from public.feedback
        where status = 'approved' and event_id is not null
        group by event_id
      ) s
    ), '[]'::json)
  );
$$;
revoke all on function public.feedback_stats() from public;
grant execute on function public.feedback_stats() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- Storage: bucket publik feedback-photos
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('feedback-photos', 'feedback-photos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Pengunjung hanya boleh upload ke folder public/ (tidak bisa menimpa/menghapus).
drop policy if exists "feedback-photos: upload" on storage.objects;
create policy "feedback-photos: upload" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'feedback-photos' and (storage.foldername(name))[1] = 'public');

-- Cover artis: hanya admin yang boleh upload ke folder covers/.
drop policy if exists "feedback-photos: admin upload cover" on storage.objects;
create policy "feedback-photos: admin upload cover" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'feedback-photos' and (storage.foldername(name))[1] = 'covers' and public.is_admin());

-- Admin perlu izin baca agar penghapusan file lewat API benar-benar berjalan
-- (tanpa ini, remove() diam-diam tidak menghapus apa pun).
drop policy if exists "feedback-photos: admin baca" on storage.objects;
create policy "feedback-photos: admin baca" on storage.objects
  for select to authenticated
  using (bucket_id = 'feedback-photos' and public.is_admin());

-- Admin boleh menghapus foto (dipakai saat feedback dihapus).
drop policy if exists "feedback-photos: admin hapus" on storage.objects;
create policy "feedback-photos: admin hapus" on storage.objects
  for delete to authenticated
  using (bucket_id = 'feedback-photos' and public.is_admin());

-- ---------------------------------------------------------------------------
-- Contoh event awal (boleh diubah/dihapus dari halaman /admin)
-- ---------------------------------------------------------------------------
insert into public.events (name, sort_order) values
  ('EXO', 10), ('NCT 127', 20), ('NCT DREAM', 30), ('Taylor Swift', 40)
on conflict (name) do nothing;

-- ---------------------------------------------------------------------------
-- DAFTARKAN ADMIN (jalankan setelah user dibuat di Authentication > Users)
-- ---------------------------------------------------------------------------
-- insert into public.admins (user_id)
-- select id from auth.users where email = 'EMAIL_KAMU@contoh.com'
-- on conflict do nothing;

-- ---------------------------------------------------------------------------
-- "Tahu thriftbynda dari mana?" (ditambahkan 23 Nov 2026; aman dijalankan ulang)
-- ---------------------------------------------------------------------------
alter table public.feedback add column if not exists source text;
alter table public.feedback drop constraint if exists feedback_source_check;
alter table public.feedback add constraint feedback_source_check
  check (source is null or source in ('instagram', 'x', 'threads', 'tiktok', 'facebook', 'whatsapp', 'teman', 'lainnya'));

-- ---------------------------------------------------------------------------
-- Username sosmed opsional (ditambahkan 23 Nov 2026; aman dijalankan ulang)
-- ---------------------------------------------------------------------------
alter table public.feedback add column if not exists social_platform text;
alter table public.feedback add column if not exists social_handle text;
alter table public.feedback drop constraint if exists feedback_social_check;
alter table public.feedback add constraint feedback_social_check check (
  (social_platform is null and social_handle is null)
  or (social_platform in ('x', 'instagram', 'threads', 'tiktok') and social_handle ~ '^[A-Za-z0-9._]{1,30}$')
);
