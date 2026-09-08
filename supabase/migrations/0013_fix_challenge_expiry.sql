-- ===========================================================================
-- 0013 — restore ensure_verification_challenge
--
-- 0012 had to widen this function's game check to allow Valorant, and rewrote
-- the whole body to do it. Two things were lost in that rewrite:
--
--   1. expires_at was dropped from the INSERT column list. The column is NOT
--      NULL with no default, so every first-time mint failed outright — the
--      loud failure, and the one that got noticed.
--
--   2. The ON CONFLICT branch set expires_at to seven days instead of thirty
--      minutes. That one was silent. A challenge good for a week is not proof
--      of liveness at all: it gives somebody a code, a week to find or borrow
--      a screenshot, and a seal at the end of it. The whole reason a bare
--      screenshot is not enough is that it can be old or somebody else's.
--
-- Restored verbatim from 0006, with Valorant added to the allowed games.
-- Idempotent.
-- ===========================================================================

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
  if p_game not in ('Apex Legends', 'Tekken 8', 'Valorant') then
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

-- Any challenge minted with the wrong window is not evidence of anything, so
-- it goes rather than being left to run out a week from now.
delete from public.verification_challenges
 where expires_at > now() + interval '1 hour';
