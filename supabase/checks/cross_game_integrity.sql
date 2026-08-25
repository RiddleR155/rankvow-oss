-- ============================================================================
-- Data-integrity check: cross-game contamination
--
-- Run this in the Supabase SQL editor any time a card looks wrong. It is the
-- query that would have caught the "Tekken God on an Apex listing" bug.
-- ============================================================================

-- 1. Every open listing, with the poster's CURRENT game beside the post's own
--    game. A row where these differ is a listing whose poster has moved on —
--    it should have been retired by the 0004 trigger.
select
  p.id,
  p.game            as post_game,
  p.min_rank,
  p.max_rank,
  p.status,
  pr.username,
  pr.main_game      as poster_game_now,
  pr.rank           as poster_rank_now,
  pr.is_verified,
  case
    when p.game = pr.main_game then 'ok'
    else 'STALE — poster moved games'
  end as verdict
from public.lfg_posts p
join public.profiles pr on pr.id = p.user_id
where p.status = 'open'
order by p.created_at desc;

-- 2. Ranks that do not belong to their own game's ladder. Should return zero
--    rows; the check constraints make this impossible, so anything here means
--    a migration did not apply.
select 'lfg_posts.min_rank' as where_, id::text, game, min_rank as value
  from public.lfg_posts where public.rank_index(game, min_rank) = 0
union all
select 'lfg_posts.max_rank', id::text, game, max_rank
  from public.lfg_posts where public.rank_index(game, max_rank) = 0
union all
select 'profiles.rank', id::text, main_game, rank
  from public.profiles where rank is not null and public.rank_index(main_game, rank) = 0
union all
select 'rank_verifications.claimed_rank', id::text, game, claimed_rank
  from public.rank_verifications where public.rank_index(game, claimed_rank) = 0;

-- 3. Counts per tab, so an "empty tab" is easy to tell apart from a broken
--    filter.
select game, status, count(*)
  from public.lfg_posts
 group by game, status
 order by game, status;
