-- ===========================================================================
-- 0012 — Valorant, and a way to ask for the next game
--
-- WHY VALORANT AND NOT SEVEN MORE GAMES
-- -------------------------------------
-- A board's worth is the chance that a post gets answered, which is roughly
-- (players in your game × in your rank band × online now). Adding games does
-- not add players — it divides the ones you have across more buckets. The
-- Discord and Facebook groups this replaces are already the "every title"
-- version, with thousands of members and no replies. Breadth is what broke
-- them.
--
-- So Apex leaves the selectable list (it is barely played in Pakistan) and
-- Valorant takes its place. Its ladder and every row that references it stay
-- valid — the app decides what is offered, this file only decides what is
-- possible.
--
-- The third game is not a guess. game_requests below lets players vote, so
-- the next one is added against real demand.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- rank_index: Valorant's ladder joins the dispatch
--
-- Radiant is a single rank, not a tier of three, so the array ends flat.
-- Only tier NAMES live here, never RR thresholds — a Riot rename is an edit
-- to one array, and nothing else in the schema moves.
-- ---------------------------------------------------------------------------
create or replace function public.rank_index(g text, r text)
returns int
language sql
immutable
parallel safe
as $fn$
  select case
    when g = 'Tekken 8' then coalesce(
      array_position(
        array[
          'Beginner','1st Dan','2nd Dan',
          'Fighter','Strategist','Combatant',
          'Brawler','Ranger','Cavalry',
          'Warrior','Assailant','Dominator',
          'Vanquisher','Destroyer','Eliminator',
          'Garyu','Shinryu','Tenryu',
          'Mighty Ruler','Flame Ruler','Battle Ruler',
          'Fujin','Raijin','Kishin','Bushin',
          'Tekken King','Tekken Emperor','Tekken God','Tekken God Supreme',
          'God of Destruction I','God of Destruction II','God of Destruction III',
          'God of Destruction IV','God of Destruction V'
        ]::text[],
        r
      ),
      0
    )
    when g = 'Valorant' then coalesce(
      array_position(
        array[
          'Iron 1','Iron 2','Iron 3',
          'Bronze 1','Bronze 2','Bronze 3',
          'Silver 1','Silver 2','Silver 3',
          'Gold 1','Gold 2','Gold 3',
          'Platinum 1','Platinum 2','Platinum 3',
          'Diamond 1','Diamond 2','Diamond 3',
          'Ascendant 1','Ascendant 2','Ascendant 3',
          'Immortal 1','Immortal 2','Immortal 3',
          'Radiant'
        ]::text[],
        r
      ),
      0
    )
    else coalesce(
      array_position(
        array[
          'Bronze IV','Bronze III','Bronze II','Bronze I',
          'Silver IV','Silver III','Silver II','Silver I',
          'Gold IV','Gold III','Gold II','Gold I',
          'Platinum IV','Platinum III','Platinum II','Platinum I',
          'Diamond IV','Diamond III','Diamond II','Diamond I',
          'Master','Predator'
        ]::text[],
        r
      ),
      0
    )
  end;
$fn$;

-- ---------------------------------------------------------------------------
-- Every game check widens to three. Apex stays legal so existing rows, and
-- anyone still holding an Apex credential, are untouched.
-- ---------------------------------------------------------------------------
alter table public.profiles drop constraint if exists profiles_main_game_valid;
alter table public.profiles
  add constraint profiles_main_game_valid
  check (main_game in ('Apex Legends', 'Tekken 8', 'Valorant'));

alter table public.rank_verifications drop constraint if exists rank_verifications_game_valid;
alter table public.rank_verifications
  add constraint rank_verifications_game_valid
  check (game in ('Apex Legends', 'Tekken 8', 'Valorant'));

alter table public.verification_challenges drop constraint if exists verification_challenges_game_valid;
alter table public.verification_challenges
  add constraint verification_challenges_game_valid
  check (game in ('Apex Legends', 'Tekken 8', 'Valorant'));

alter table public.squad_nights drop constraint if exists squad_nights_game_valid;
alter table public.squad_nights
  add constraint squad_nights_game_valid
  check (game in ('Apex Legends', 'Tekken 8', 'Valorant'));

alter table public.match_confirmations drop constraint if exists match_confirmations_game_valid;
alter table public.match_confirmations
  add constraint match_confirmations_game_valid
  check (game in ('Apex Legends', 'Tekken 8', 'Valorant'));

alter table public.lfg_posts drop constraint if exists lfg_posts_game_valid;
alter table public.lfg_posts
  add constraint lfg_posts_game_valid
  check (game in ('Apex Legends', 'Tekken 8', 'Valorant'));

-- ---------------------------------------------------------------------------
-- The rank index columns are stored, so replacing the function above does not
-- recompute them. No row carries a Valorant rank yet, but dropping and
-- re-adding is the only way to guarantee that stays true.
-- ---------------------------------------------------------------------------
alter table public.lfg_posts drop constraint if exists lfg_posts_rank_valid;
alter table public.lfg_posts drop column if exists min_rank_idx;
alter table public.lfg_posts drop column if exists max_rank_idx;

alter table public.lfg_posts
  add column min_rank_idx int generated always as (public.rank_index(game, min_rank)) stored;
alter table public.lfg_posts
  add column max_rank_idx int generated always as (public.rank_index(game, max_rank)) stored;

alter table public.lfg_posts
  add constraint lfg_posts_rank_valid
  check (
    public.rank_index(game, min_rank) > 0
    and public.rank_index(game, max_rank) > 0
    and public.rank_index(game, min_rank) <= public.rank_index(game, max_rank)
  );

-- ---------------------------------------------------------------------------
-- Party size is per game: Valorant is a five stack, Apex trios, Tekken 1v1.
-- The number stored is how many OTHER players the post is asking for.
-- ---------------------------------------------------------------------------
alter table public.lfg_posts drop constraint if exists lfg_posts_players_range;
alter table public.lfg_posts
  add constraint lfg_posts_players_range
  check (
    players_needed between 1 and 4
    and (game <> 'Tekken 8' or players_needed = 1)
    and (game <> 'Apex Legends' or players_needed <= 2)
    and (game <> 'Valorant' or players_needed <= 4)
  );

-- ---------------------------------------------------------------------------
-- The challenge RPC validates the game itself, so it needs the new name too.
-- ---------------------------------------------------------------------------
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

  v_code := (
    select string_agg(
      substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1),
      ''
    )
    from generate_series(1, 6)
  );

  insert into public.verification_challenges (user_id, game, code)
  values (auth.uid(), p_game, v_code)
  on conflict (user_id, game) do update
    set code = excluded.code,
        created_at = now(),
        expires_at = now() + interval '7 days';

  return v_code;
end;
$fn$;

-- ---------------------------------------------------------------------------
-- A second screenshot, for games whose challenge is not on the rank screen
--
-- Valorant shows your rank on the career screen and your crosshair profile in
-- settings, and the crosshair profile name is the only free text every account
-- has. One column, nullable, because every other game still sends one shot —
-- an extra upload is somewhere a real player gives up.
-- ---------------------------------------------------------------------------
alter table public.rank_verifications
  add column if not exists challenge_screenshot_url text;

-- ===========================================================================
-- game_requests — which game to add next, decided by demand rather than guess
--
-- One vote per player per game. There is no free-text field on purpose: an
-- open box produces a hundred one-off answers and no decision, while a fixed
-- list produces a number you can act on.
-- ===========================================================================
create table if not exists public.game_requests (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  game       text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, game),
  constraint game_requests_game_valid check (
    game in (
      'Apex Legends',
      'CS2',
      'Call of Duty: Warzone',
      'Fortnite',
      'Marvel Rivals',
      'Rocket League',
      'The Finals'
    )
  )
);

alter table public.game_requests enable row level security;

-- Everyone signed in can read the tally; that visible count is the point.
drop policy if exists game_requests_read on public.game_requests;
create policy game_requests_read on public.game_requests
  for select to authenticated using (true);

drop policy if exists game_requests_insert on public.game_requests;
create policy game_requests_insert on public.game_requests
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists game_requests_delete on public.game_requests;
create policy game_requests_delete on public.game_requests
  for delete to authenticated using (user_id = auth.uid());

create index if not exists game_requests_game_idx
  on public.game_requests (game);

/**
 * The tally, plus whether the caller has voted.
 *
 * A plain select could produce the counts, but it would also let anyone list
 * who voted for what. This returns numbers only, and one boolean about you.
 */
create or replace function public.game_request_tally()
returns table (game text, votes int, mine boolean)
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select
    r.game,
    count(*)::int,
    bool_or(r.user_id = auth.uid())
  from public.game_requests r
  group by r.game
  order by count(*) desc, r.game;
$fn$;

revoke all on function public.game_request_tally() from public;
grant execute on function public.game_request_tally() to authenticated;
