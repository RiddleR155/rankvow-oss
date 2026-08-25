-- ============================================================================
-- Rankvow — proof-of-liveness for rank screenshots
--
-- A bare screenshot proves almost nothing: it can be edited, borrowed from a
-- friend, or pulled off Google. This adds a per-player challenge that has to
-- be visible IN the screenshot, so an image is only good for the person it was
-- issued to, and only for the next half hour.
--
-- It also records a perceptual hash of every submission so the same picture
-- turning up on two accounts is caught automatically.
--
-- Run after 0005_verify_any_game.sql. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- The challenge
--
-- One live challenge per (player, game). The code is generated in the database
-- and the table is NOT writable by users — otherwise somebody could set their
-- own code to match a screenshot they already had, which defeats the point.
-- ---------------------------------------------------------------------------
create table if not exists public.verification_challenges (
  user_id    uuid not null references public.profiles(id) on delete cascade,
  game       text not null,
  code       text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  primary key (user_id, game),
  constraint verification_challenges_game_valid
    check (game in ('Apex Legends', 'Tekken 8'))
);

alter table public.verification_challenges enable row level security;

-- Readable by its owner; nobody writes it directly.
drop policy if exists verification_challenges_select_own on public.verification_challenges;
create policy verification_challenges_select_own on public.verification_challenges
  for select to authenticated using (user_id = auth.uid());

grant select on public.verification_challenges to authenticated;

/**
 * Hand back the caller's live challenge for a game, minting a new one if there
 * is none or the old one has expired.
 *
 * SECURITY DEFINER because the caller must not be able to choose their own
 * code. Thirty minutes is long enough to alt-tab into the game and back.
 */
create or replace function public.ensure_verification_challenge(p_game text)
returns text
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_code text;
begin
  if auth.uid() is null then
    raise exception 'Not signed in';
  end if;
  if p_game not in ('Apex Legends', 'Tekken 8') then
    raise exception 'Unknown game';
  end if;

  select code into v_code
    from public.verification_challenges
   where user_id = auth.uid() and game = p_game and expires_at > now();

  if v_code is not null then
    return v_code;
  end if;

  -- Six characters from a deliberately unambiguous alphabet: no O/0, no I/1.
  v_code := (
    select string_agg(
      substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1),
      ''
    )
    from generate_series(1, 6)
  );

  insert into public.verification_challenges (user_id, game, code, expires_at)
  values (auth.uid(), p_game, v_code, now() + interval '30 minutes')
  on conflict (user_id, game)
  do update set code = excluded.code,
                created_at = now(),
                expires_at = excluded.expires_at;

  return v_code;
end;
$fn$;

-- ---------------------------------------------------------------------------
-- What the submission carries
--
--   challenge_code   the code that was live when it was sent, so the reviewer
--                    compares against a fixed value rather than a moving one
--   screenshot_hash  64-bit average hash as hex, for duplicate detection
-- ---------------------------------------------------------------------------
alter table public.rank_verifications
  add column if not exists challenge_code text;

alter table public.rank_verifications
  add column if not exists screenshot_hash text;

create index if not exists rank_verifications_hash_idx
  on public.rank_verifications (screenshot_hash)
  where screenshot_hash is not null;

-- ---------------------------------------------------------------------------
-- Stamp the live challenge onto every submission, in the database rather than
-- in application code, so a hand-rolled API call cannot skip it.
-- ---------------------------------------------------------------------------
create or replace function public.rank_verifications_attach_challenge()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
begin
  select code into new.challenge_code
    from public.verification_challenges
   where user_id = new.user_id and game = new.game and expires_at > now();

  return new;
end;
$fn$;

drop trigger if exists rank_verifications_attach_challenge on public.rank_verifications;
create trigger rank_verifications_attach_challenge
  before insert on public.rank_verifications
  for each row execute function public.rank_verifications_attach_challenge();

-- ---------------------------------------------------------------------------
-- Duplicate lookup for the review queue: who else has sent this same picture?
-- Admin-only, and it deliberately ignores the reviewer's own past rows.
-- ---------------------------------------------------------------------------
create or replace function public.screenshot_duplicates(p_verification_id uuid)
returns table (other_user uuid, other_username text, submitted_at timestamptz)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_hash text;
  v_user uuid;
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Admins only';
  end if;

  select screenshot_hash, user_id into v_hash, v_user
    from public.rank_verifications where id = p_verification_id;

  if v_hash is null then
    return;
  end if;

  return query
    select v.user_id, p.username, v.submitted_at
      from public.rank_verifications v
      join public.profiles p on p.id = v.user_id
     where v.screenshot_hash = v_hash
       and v.id <> p_verification_id
       and v.user_id <> v_user
     order by v.submitted_at desc
     limit 5;
end;
$fn$;
