-- ============================================================================
-- Rankvow — retire listings a player can no longer service
--
-- A profile carries one game and one rank. When someone switches their main
-- game, any open listing they left behind for the previous game becomes
-- misleading: the card would advertise a poster whose displayed rank now
-- belongs to a different ladder entirely.
--
-- Closing those listings at the source is better than papering over it in the
-- UI, because the listing itself is dead — that player is not looking for an
-- Apex squad any more.
--
-- Run after 0003_tekken.sql. Idempotent.
-- ============================================================================

create or replace function public.profiles_retire_stale_posts()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
begin
  if new.main_game is distinct from old.main_game then
    update public.lfg_posts
       set status = 'expired'
     where user_id = new.id
       and game = old.main_game
       and status = 'open';
  end if;
  return new;
end;
$fn$;

drop trigger if exists profiles_retire_stale_posts on public.profiles;
create trigger profiles_retire_stale_posts
  after update of main_game on public.profiles
  for each row execute function public.profiles_retire_stale_posts();

-- One-off cleanup for listings that already went stale before this trigger
-- existed: any open post whose owner has since moved to another game.
update public.lfg_posts p
   set status = 'expired'
  from public.profiles pr
 where pr.id = p.user_id
   and p.status = 'open'
   and p.game is distinct from pr.main_game;
