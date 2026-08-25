-- ============================================================================
-- Rankvow — second game: Tekken 8 (1v1 opponent finder)
--
-- Apex is squad-based; Tekken is 1v1. They share profiles, verification and
-- chat, but not the squad mechanics. Run after 0002_rls.sql.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Game-aware rank ordering.
--
-- The single-argument rank_index() from 0001 stays (Apex only) because
-- constraints and generated columns from that migration still reference it
-- while this file is running. Everything switches to the two-argument form
-- below, which dispatches on the game.
--
-- Tekken adjusts its ranked ladder between seasons. Only tier NAMES live here,
-- never point thresholds, so a season change is an edit to one array.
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
-- profiles: main_game becomes a real choice, and rank is validated against it
-- ---------------------------------------------------------------------------
alter table public.profiles drop constraint if exists profiles_main_game_valid;
alter table public.profiles
  add constraint profiles_main_game_valid
  check (main_game in ('Apex Legends', 'Tekken 8'));

alter table public.profiles drop constraint if exists profiles_rank_valid;
alter table public.profiles
  add constraint profiles_rank_valid
  check (rank is null or public.rank_index(main_game, rank) > 0);

-- ---------------------------------------------------------------------------
-- rank_verifications: a submission is always for one game
-- ---------------------------------------------------------------------------
alter table public.rank_verifications
  add column if not exists game text not null default 'Apex Legends';

alter table public.rank_verifications drop constraint if exists rank_verifications_game_valid;
alter table public.rank_verifications
  add constraint rank_verifications_game_valid
  check (game in ('Apex Legends', 'Tekken 8'));

alter table public.rank_verifications drop constraint if exists rank_verifications_rank_valid;
alter table public.rank_verifications
  add constraint rank_verifications_rank_valid
  check (public.rank_index(game, claimed_rank) > 0);

-- ---------------------------------------------------------------------------
-- lfg_posts: every listing belongs to a game
--
-- The generated index columns have to be dropped and recreated — a generated
-- column's expression cannot be altered in place, and they now need to read
-- the game alongside the rank.
-- ---------------------------------------------------------------------------
alter table public.lfg_posts
  add column if not exists game text not null default 'Apex Legends';

alter table public.lfg_posts drop constraint if exists lfg_posts_rank_valid;
alter table public.lfg_posts drop column if exists min_rank_idx;
alter table public.lfg_posts drop column if exists max_rank_idx;

alter table public.lfg_posts
  add column min_rank_idx int generated always as (public.rank_index(game, min_rank)) stored;
alter table public.lfg_posts
  add column max_rank_idx int generated always as (public.rank_index(game, max_rank)) stored;

alter table public.lfg_posts drop constraint if exists lfg_posts_game_valid;
alter table public.lfg_posts
  add constraint lfg_posts_game_valid
  check (game in ('Apex Legends', 'Tekken 8'));

alter table public.lfg_posts
  add constraint lfg_posts_rank_valid
  check (
    public.rank_index(game, min_rank) > 0
    and public.rank_index(game, max_rank) > 0
    and public.rank_index(game, min_rank) <= public.rank_index(game, max_rank)
  );

-- Tekken is 1v1: one opponent, never a squad slot count.
alter table public.lfg_posts drop constraint if exists lfg_posts_players_range;
alter table public.lfg_posts
  add constraint lfg_posts_players_range
  check (
    players_needed between 1 and 2
    and (game <> 'Tekken 8' or players_needed = 1)
  );

create index if not exists lfg_posts_open_game_idx
  on public.lfg_posts (game, created_at desc) where status = 'open';

-- ---------------------------------------------------------------------------
-- Switching your main game invalidates the seal for the same reason changing
-- your rank does: the screenshot on file no longer proves what is displayed.
-- ---------------------------------------------------------------------------
create or replace function public.profiles_guard_trusted_columns()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
begin
  if auth.uid() is not null and auth.uid() = new.id and not public.is_admin(auth.uid()) then
    new.is_admin := old.is_admin;
    new.is_verified := old.is_verified;
    new.created_at := old.created_at;

    if new.rank is distinct from old.rank
       or new.main_game is distinct from old.main_game then
      new.is_verified := false;
    end if;
  end if;
  return new;
end;
$fn$;

-- ---------------------------------------------------------------------------
-- Posting requires a submitted verification for THAT game. An Apex screenshot
-- is not evidence of a Tekken rank, so it should not unlock Tekken listings.
-- ---------------------------------------------------------------------------
drop policy if exists lfg_posts_insert_own on public.lfg_posts;
create policy lfg_posts_insert_own on public.lfg_posts
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1
        from public.rank_verifications v
       where v.user_id = auth.uid()
         and v.game = lfg_posts.game
    )
  );
