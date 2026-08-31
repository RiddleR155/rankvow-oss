-- ============================================================================
-- Rankvow — post-match confirmation
--
-- This is the only mechanism in the product that can catch boosting. A
-- screenshot proves an ACCOUNT holds a rank; it cannot show who earned it. A
-- boosted account's rank is genuinely real, so no amount of image checking
-- will ever see it. The one place boosting becomes visible is when the person
-- actually plays — which is what this asks about.
--
-- Deliberately NOT a public rating. Stars and scores turn into a weapon and
-- make people afraid to decline a squad. This is a private, two-option
-- question whose only consumer is the review queue.
--
-- It also does NOT revoke anything automatically. Three friends could
-- otherwise collude to strip a rival's seal. Crossing the threshold raises the
-- player in an admin view; a person still decides.
--
-- Run after 0010_squad_nights.sql. Idempotent.
-- ============================================================================

do $$ begin
  create type public.match_verdict as enum ('matched', 'below');
exception when duplicate_object then null; end $$;

create table if not exists public.match_confirmations (
  id         uuid primary key default gen_random_uuid(),
  thread_id  uuid not null references public.chat_threads(id) on delete cascade,
  rater_id   uuid not null references public.profiles(id) on delete cascade,
  rated_id   uuid not null references public.profiles(id) on delete cascade,
  game       text not null,
  verdict    public.match_verdict not null,
  created_at timestamptz not null default now(),
  constraint match_confirmations_not_self check (rater_id <> rated_id),
  constraint match_confirmations_game_valid
    check (game in ('Apex Legends', 'Tekken 8')),
  -- One verdict per person, per person, per thread.
  unique (thread_id, rater_id, rated_id)
);

create index if not exists match_confirmations_rated_idx
  on public.match_confirmations (rated_id, game, verdict);

alter table public.match_confirmations enable row level security;

/**
 * The rated player must never see who said what — otherwise the honest answer
 * becomes the socially expensive one, and everybody starts saying "matched".
 * Visible to its author and to admins, nobody else.
 */
drop policy if exists match_confirmations_select on public.match_confirmations;
create policy match_confirmations_select on public.match_confirmations
  for select to authenticated
  using (rater_id = auth.uid() or public.is_admin(auth.uid()));

/**
 * You may only answer about somebody you actually played with, and only if
 * your own rank has been confirmed. An unverified account's opinion is free to
 * create, so it cannot be allowed to carry weight.
 */
drop policy if exists match_confirmations_insert on public.match_confirmations;
create policy match_confirmations_insert on public.match_confirmations
  for insert to authenticated
  with check (
    rater_id = auth.uid()
    and rated_id <> auth.uid()
    and public.is_thread_participant(thread_id, auth.uid())
    and public.is_thread_participant(thread_id, rated_id)
    and not public.is_blocked(auth.uid(), rated_id)
    and exists (
      select 1 from public.profiles p
       where p.id = auth.uid() and p.is_verified
    )
  );

grant select, insert on public.match_confirmations to authenticated;

-- ---------------------------------------------------------------------------
-- Standing: what the confirmations add up to
-- ---------------------------------------------------------------------------

/**
 * How a player's credential is holding up in one game.
 *
 * Counts DISTINCT raters rather than rows, so somebody cannot move the number
 * by matching with the same person repeatedly.
 */
create or replace function public.credential_standing(p_user_id uuid, p_game text)
returns table (matched_count int, below_count int)
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select
    count(distinct rater_id) filter (where verdict = 'matched')::int,
    count(distinct rater_id) filter (where verdict = 'below')::int
  from public.match_confirmations
  where rated_id = p_user_id and game = p_game;
$fn$;

/**
 * Players whose credential is being disputed, for the review queue.
 *
 * Two distinct verified players disagreeing is enough to look; it is not
 * enough to act, which is why this returns a list for a human rather than
 * revoking anything.
 */
create or replace function public.disputed_credentials(p_threshold int default 2)
returns table (
  user_id       uuid,
  username      text,
  game          text,
  rank          text,
  matched_count int,
  below_count   int
)
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select
    c.rated_id,
    p.username,
    c.game,
    p.rank,
    count(distinct c.rater_id) filter (where c.verdict = 'matched')::int,
    count(distinct c.rater_id) filter (where c.verdict = 'below')::int
  from public.match_confirmations c
  join public.profiles p on p.id = c.rated_id
  where public.is_admin(auth.uid())
  group by c.rated_id, p.username, c.game, p.rank
  having count(distinct c.rater_id) filter (where c.verdict = 'below') >= p_threshold
  order by count(distinct c.rater_id) filter (where c.verdict = 'below') desc;
$fn$;

/**
 * Withdraw a credential.
 *
 * Marks every approved submission for that game rejected, so the credential
 * disappears from cards and listings, and clears the seal if that is the game
 * currently on show. The player can submit a fresh screenshot afterwards —
 * this is a withdrawal, not a ban.
 */
create or replace function public.revoke_credential(
  p_user_id uuid,
  p_game text,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Only an admin can withdraw a credential';
  end if;

  update public.rank_verifications
     set status      = 'rejected',
         reviewed_by = auth.uid(),
         reviewed_at = now(),
         review_note = coalesce(p_note, 'Withdrawn after post-match reports')
   where user_id = p_user_id and game = p_game and status = 'approved';

  update public.profiles
     set is_verified = false
   where id = p_user_id and main_game = p_game;
end;
$fn$;
