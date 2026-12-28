-- Undangan digital: skema, constraint, fungsi, dan Row Level Security.
--
-- Model akses
--   anon           : tidak punya akses apa pun ke tabel maupun fungsi di sini.
--   authenticated  : hanya yang terdaftar di public.admin_users (is_admin()).
--   service_role   : dipakai server Next.js untuk memanggil fungsi publik
--                    get_invitation / submit_rsvp / hit_rate_limit.

-- ---------------------------------------------------------------------------
-- Tabel
-- ---------------------------------------------------------------------------

create table public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.guests (
  id uuid primary key default gen_random_uuid(),
  -- 32 karakter heksadesimal acak dari sumber kriptografis.
  invitation_token text not null unique
    default replace(gen_random_uuid()::text, '-', '')
    check (invitation_token ~ '^[A-Za-z0-9_-]{20,64}$'),
  guest_name text not null check (char_length(btrim(guest_name)) between 1 and 160),
  guest_group text check (char_length(guest_group) <= 80),
  max_attendees integer not null default 5 check (max_attendees between 1 and 20),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index guests_created_at_idx on public.guests (created_at desc);

create table public.rsvps (
  id uuid primary key default gen_random_uuid(),
  -- unique: satu RSVP untuk satu undangan.
  guest_id uuid not null unique references public.guests (id) on delete cascade,
  attendance_status text not null check (attendance_status in ('attending', 'not_attending')),
  attendee_count integer,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- "is not null" ditulis eksplisit: CHECK yang bernilai NULL dianggap lolos.
  constraint rsvps_count_matches_status check (
    (attendance_status = 'attending' and attendee_count is not null and attendee_count >= 1)
    or (attendance_status = 'not_attending' and attendee_count is null)
  )
);

create index rsvps_status_idx on public.rsvps (attendance_status);
create index rsvps_updated_at_idx on public.rsvps (updated_at desc);

create table public.event_settings (
  id uuid primary key default gen_random_uuid(),
  event_name text not null,
  celebrant_name text not null,
  event_date timestamptz,                     -- waktu mulai acara yang absolut
  start_time text check (start_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  end_time text check (end_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  timezone text not null default 'Asia/Jakarta'
    check (timezone in ('Asia/Jakarta', 'Asia/Makassar', 'Asia/Jayapura')),
  venue_name text not null,
  venue_address text not null,
  google_maps_url text check (google_maps_url ~ '^https://'),
  invitation_message text not null,
  default_max_attendees integer not null default 5 check (default_max_attendees between 1 and 20),
  is_published boolean not null default false,
  updated_at timestamptz not null default now()
);

-- Hanya boleh ada satu baris pengaturan.
create unique index event_settings_singleton on public.event_settings ((true));

create table public.rate_limits (
  key text primary key,
  window_start timestamptz not null default now(),
  hits integer not null default 1
);

-- ---------------------------------------------------------------------------
-- Trigger
-- ---------------------------------------------------------------------------

create function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger guests_touch before update on public.guests
  for each row execute function public.touch_updated_at();
create trigger rsvps_touch before update on public.rsvps
  for each row execute function public.touch_updated_at();
create trigger event_settings_touch before update on public.event_settings
  for each row execute function public.touch_updated_at();

-- Batas per undangan ada di tabel lain, sehingga harus dijaga oleh trigger.
create function public.enforce_attendee_limit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_max integer;
begin
  if new.attendance_status = 'attending' then
    -- "for share" mencegah batas berubah di tengah penyimpanan RSVP.
    select max_attendees into v_max from public.guests where id = new.guest_id for share;
    if new.attendee_count > v_max then
      raise exception 'ATTENDEE_LIMIT' using errcode = 'P0001';
    end if;
  end if;
  return new;
end $$;

create trigger rsvps_attendee_limit before insert or update on public.rsvps
  for each row execute function public.enforce_attendee_limit();

-- Sebaliknya: batas tidak boleh diturunkan di bawah jumlah yang sudah dikonfirmasi.
create function public.enforce_limit_not_below_rsvp() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (
    select 1 from public.rsvps
    where guest_id = new.id and attendee_count > new.max_attendees
  ) then
    raise exception 'MAX_BELOW_RSVP' using errcode = 'P0001';
  end if;
  return new;
end $$;

create trigger guests_limit_not_below_rsvp before update of max_attendees on public.guests
  for each row execute function public.enforce_limit_not_below_rsvp();

-- ---------------------------------------------------------------------------
-- Fungsi untuk undangan publik (hanya service_role)
-- ---------------------------------------------------------------------------

-- Hanya mengembalikan data yang perlu dilihat pemegang token; tanpa ID internal.
create function public.get_invitation(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'guest_name', g.guest_name,
    'max_attendees', g.max_attendees,
    'rsvp', case when r.id is null then null else jsonb_build_object(
      'status', r.attendance_status,
      'count', r.attendee_count
    ) end,
    'event', jsonb_build_object(
      'event_name', e.event_name,
      'celebrant_name', e.celebrant_name,
      'event_date', e.event_date,
      'start_time', e.start_time,
      'end_time', e.end_time,
      'timezone', e.timezone,
      'venue_name', e.venue_name,
      'venue_address', e.venue_address,
      'google_maps_url', e.google_maps_url,
      'invitation_message', e.invitation_message,
      'is_published', e.is_published
    )
  )
  from public.guests g
  cross join public.event_settings e
  left join public.rsvps r on r.guest_id = g.id
  where g.invitation_token = p_token and g.is_active;
$$;

create function public.submit_rsvp(p_token text, p_status text, p_count integer) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_guest_id uuid;
begin
  select g.id into v_guest_id
  from public.guests g cross join public.event_settings e
  where g.invitation_token = p_token and g.is_active and e.is_published;

  if v_guest_id is null then
    raise exception 'INVITATION_NOT_FOUND' using errcode = 'P0001';
  end if;

  insert into public.rsvps as r (guest_id, attendance_status, attendee_count)
  values (v_guest_id, p_status, p_count)
  on conflict (guest_id) do update
    set attendance_status = excluded.attendance_status,
        attendee_count = excluded.attendee_count;

  return jsonb_build_object('status', p_status, 'count', p_count);
end $$;

-- true = masih di bawah batas. Disimpan di database agar berlaku lintas instance serverless.
create function public.hit_rate_limit(p_key text, p_limit integer, p_window_seconds integer)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_hits integer;
begin
  delete from public.rate_limits where window_start < now() - interval '1 day';

  insert into public.rate_limits as l (key) values (p_key)
  on conflict (key) do update set
    hits = case when l.window_start < now() - make_interval(secs => p_window_seconds)
                then 1 else l.hits + 1 end,
    window_start = case when l.window_start < now() - make_interval(secs => p_window_seconds)
                then now() else l.window_start end
  returning hits into v_hits;

  return v_hits <= p_limit;
end $$;

-- ---------------------------------------------------------------------------
-- Fungsi untuk admin
-- ---------------------------------------------------------------------------

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()));
$$;

-- security invoker: RLS tetap berlaku, non-admin mendapat angka nol.
create function public.get_rsvp_stats() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'total_invitations', (select count(*) from public.guests),
    'confirmed', count(*) filter (where attendance_status = 'attending'),
    'declined', count(*) filter (where attendance_status = 'not_attending'),
    'expected_attendees', coalesce(sum(attendee_count) filter (where attendance_status = 'attending'), 0)
  )
  from public.rsvps;
$$;

-- ---------------------------------------------------------------------------
-- Hak akses & RLS
-- ---------------------------------------------------------------------------

alter table public.admin_users enable row level security;
alter table public.guests enable row level security;
alter table public.rsvps enable row level security;
alter table public.event_settings enable row level security;
alter table public.rate_limits enable row level security;

revoke all on public.admin_users, public.guests, public.rsvps,
  public.event_settings, public.rate_limits from anon, authenticated;

grant select, insert, update, delete on public.guests to authenticated;
grant select on public.rsvps to authenticated;
grant select, update on public.event_settings to authenticated;

create policy "admin kelola tamu" on public.guests for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "admin lihat rsvp" on public.rsvps for select to authenticated
  using ((select public.is_admin()));
create policy "admin lihat pengaturan" on public.event_settings for select to authenticated
  using ((select public.is_admin()));
create policy "admin ubah pengaturan" on public.event_settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
-- admin_users & rate_limits sengaja tanpa policy: hanya lewat fungsi / SQL Editor.

-- Supabase memberi EXECUTE ke anon/authenticated secara default; cabut semuanya dulu.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.get_invitation(text) to service_role;
grant execute on function public.submit_rsvp(text, text, integer) to service_role;
grant execute on function public.hit_rate_limit(text, integer, integer) to service_role;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.get_rsvp_stats() to authenticated;

-- ---------------------------------------------------------------------------
-- Data awal: placeholder yang jelas, belum dipublikasikan
-- ---------------------------------------------------------------------------

insert into public.event_settings
  (event_name, celebrant_name, venue_name, venue_address, invitation_message)
values (
  'Perayaan Ulang Tahun ke-65',
  '[NAMA YANG BERULANG TAHUN]',
  '[LOKASI ACARA]',
  '[ALAMAT LENGKAP]',
  E'Dengan penuh rasa syukur atas perjalanan kehidupan selama 65 tahun, kami mengundang Bapak/Ibu untuk hadir dan berbagi kebahagiaan dalam perayaan istimewa ini.\n\nKehadiran Bapak/Ibu akan menjadi sukacita dan kehormatan bagi kami.'
);
