-- ============================================================================
-- Rankvow — the public credential card
--
-- The verified card is the product's distribution: somebody pastes their link
-- into a Discord server and the stamp does the arguing. For that the link has
-- to open for people who are not signed in.
--
-- Rather than loosening RLS on `profiles` — which would expose availability,
-- bio, city and everything else to anonymous scraping — this exposes one
-- narrow, read-only function returning exactly the fields a credential needs.
-- Everything practical stays behind the login.
--
-- Run after 0008_handles.sql. Idempotent.
-- ============================================================================

/**
 * The public face of a player: who they are and what a human has confirmed.
 *
 * Deliberately omits city, availability, languages, mic, bio and handles. A
 * card is a credential, not a profile.
 *
 * Returns nothing at all for players with no approved verification — an
 * unverified card would say nothing worth sharing, and publishing one would be
 * exposure without benefit.
 */
create or replace function public.public_card(p_username text)
returns table (
  username     text,
  avatar_url   text,
  main_game    text,
  member_since timestamptz,
  game         text,
  rank         text,
  verified_at  timestamptz
)
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select
    p.username,
    p.avatar_url,
    p.main_game,
    p.created_at as member_since,
    c.game,
    c.claimed_rank as rank,
    c.reviewed_at as verified_at
  from public.profiles p
  join lateral (
    -- Latest approved verification per game.
    select distinct on (v.game) v.game, v.claimed_rank, v.reviewed_at
      from public.rank_verifications v
     where v.user_id = p.id and v.status = 'approved'
     order by v.game, v.reviewed_at desc
  ) c on true
  where lower(p.username) = lower(p_username)
  order by c.reviewed_at desc;
$fn$;

-- Readable without a session; that is the entire point of the card.
grant execute on function public.public_card(text) to anon, authenticated;
