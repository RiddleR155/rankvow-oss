-- ============================================================================
-- Rankvow — Squad Nights
--
-- A two-sided board needs density, and a young one does not have it. Spreading
-- forty players across a week leaves every visit looking dead; putting the
-- same forty in one three-hour window makes the board look busy and, more to
-- the point, actually lets them find each other.
--
-- So: scheduled windows, announced by the founder, that people commit to in
-- advance. The RSVP count is the product — it is proof of life before anybody
-- has posted anything.
--
-- Run after 0009_public_card.sql. Idempotent.
-- ============================================================================

create table if not exists public.squad_nights (
  id         uuid primary key default gen_random_uuid(),
  game       text not null,
  title      text not null,
  city       text not null default 'Lahore',
  starts_at  timestamptz not null,
  ends_at    timestamptz not null,
  note       text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint squad_nights_game_valid check (game in ('Apex Legends', 'Tekken 8')),
  constraint squad_nights_window check (ends_at > starts_at),
  constraint squad_nights_title_length check (char_length(title) between 3 and 80),
  constraint squad_nights_note_length check (note is null or char_length(note) <= 240)
);

create index if not exists squad_nights_upcoming_idx
  on public.squad_nights (game, starts_at);

alter table public.squad_nights enable row level security;

-- Everybody signed in can see them; only the founder schedules them.
drop policy if exists squad_nights_select on public.squad_nights;
create policy squad_nights_select on public.squad_nights
  for select to authenticated using (true);

drop policy if exists squad_nights_write_admin on public.squad_nights;
create policy squad_nights_write_admin on public.squad_nights
  for insert to authenticated with check (public.is_admin(auth.uid()));

drop policy if exists squad_nights_update_admin on public.squad_nights;
create policy squad_nights_update_admin on public.squad_nights
  for update to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

drop policy if exists squad_nights_delete_admin on public.squad_nights;
create policy squad_nights_delete_admin on public.squad_nights
  for delete to authenticated using (public.is_admin(auth.uid()));

grant select on public.squad_nights to authenticated;
grant insert, update, delete on public.squad_nights to authenticated;

-- ---------------------------------------------------------------------------
-- Who is coming
--
-- Deliberately readable by everyone signed in: seeing "14 going, 9 verified"
-- is the entire mechanism. A private RSVP would prove nothing to anybody.
-- ---------------------------------------------------------------------------
create table if not exists public.squad_night_rsvps (
  night_id   uuid not null references public.squad_nights(id) on delete cascade,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (night_id, user_id)
);

create index if not exists squad_night_rsvps_night_idx
  on public.squad_night_rsvps (night_id);

alter table public.squad_night_rsvps enable row level security;

drop policy if exists squad_night_rsvps_select on public.squad_night_rsvps;
create policy squad_night_rsvps_select on public.squad_night_rsvps
  for select to authenticated
  -- A blocked player drops out of your view of the guest list too.
  using (not public.is_blocked(auth.uid(), user_id));

drop policy if exists squad_night_rsvps_insert_own on public.squad_night_rsvps;
create policy squad_night_rsvps_insert_own on public.squad_night_rsvps
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists squad_night_rsvps_delete_own on public.squad_night_rsvps;
create policy squad_night_rsvps_delete_own on public.squad_night_rsvps
  for delete to authenticated using (user_id = auth.uid());

grant select, insert, delete on public.squad_night_rsvps to authenticated;
