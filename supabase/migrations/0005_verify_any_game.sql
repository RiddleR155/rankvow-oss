-- ============================================================================
-- Rankvow — verify for whichever game you choose
--
-- Until now a submission was implicitly for whatever game the profile happened
-- to be set to. Letting people pick the game on the verify form needs two
-- changes underneath it.
--
-- Run after 0004_stale_posts.sql. Idempotent.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. One pending submission PER GAME, not per person.
--
-- The games are independent ladders, so waiting on an Apex review should not
-- block someone from submitting their Tekken card.
-- ---------------------------------------------------------------------------
drop index if exists public.rank_verifications_one_pending_idx;

create unique index if not exists rank_verifications_one_pending_per_game_idx
  on public.rank_verifications (user_id, game) where status = 'pending';

-- ---------------------------------------------------------------------------
-- 2. Approving a submission moves the profile to that game.
--
-- `profiles_rank_valid` checks the rank against `main_game`, so writing a
-- Tekken rank onto a profile still set to Apex would violate the constraint.
-- Approval therefore sets both: you verified Tekken, so your profile now shows
-- Tekken. The 0004 trigger retires any open Apex listings on the way through,
-- which is what should happen anyway.
-- ---------------------------------------------------------------------------
create or replace function public.review_verification(
  p_verification_id uuid,
  p_approve boolean,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_row public.rank_verifications%rowtype;
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Only an admin can review verifications';
  end if;

  select * into v_row from public.rank_verifications where id = p_verification_id for update;
  if not found then
    raise exception 'Verification not found';
  end if;
  if v_row.status <> 'pending' then
    raise exception 'This verification has already been reviewed';
  end if;

  update public.rank_verifications
     set status      = case when p_approve then 'approved' else 'rejected' end::public.verification_status,
         reviewed_by = auth.uid(),
         reviewed_at = now(),
         review_note = p_note
   where id = p_verification_id;

  if p_approve then
    -- The approved screenshot becomes the displayed game AND rank.
    update public.profiles
       set is_verified = true,
           main_game   = v_row.game,
           rank        = v_row.claimed_rank
     where id = v_row.user_id;
  else
    -- Only strip the seal if the rejection concerns the game currently shown.
    update public.profiles
       set is_verified = false
     where id = v_row.user_id
       and main_game = v_row.game;
  end if;
end;
$fn$;
