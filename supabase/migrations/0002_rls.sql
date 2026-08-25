-- ============================================================================
-- Rankvow MVP — helper functions, triggers, RLS policies, storage, realtime
-- Run after 0001_init.sql.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- Helper functions
--
-- These are SECURITY DEFINER so they can look at rows the caller cannot see
-- directly. Without that, a policy on chat_participants that reads
-- chat_participants recurses infinitely.
-- ---------------------------------------------------------------------------
create or replace function public.is_admin(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select coalesce((select p.is_admin from public.profiles p where p.id = uid), false);
$fn$;

create or replace function public.is_thread_participant(tid uuid, uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select exists (
    select 1 from public.chat_participants cp
    where cp.thread_id = tid and cp.user_id = uid
  );
$fn$;

-- ---------------------------------------------------------------------------
-- Protect trust-bearing columns.
--
-- RLS is row-level, not column-level, so a user who can update their own
-- profile could otherwise set is_verified = true themselves — which would
-- defeat the entire product. This trigger reverts those columns for
-- self-updates, and resets verification if a verified user edits their rank.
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

    -- Changing your own rank invalidates the badge: the screenshot on file
    -- no longer proves the rank being displayed.
    if new.rank is distinct from old.rank then
      new.is_verified := false;
    end if;
  end if;
  return new;
end;
$fn$;

drop trigger if exists profiles_guard_trusted_columns on public.profiles;
create trigger profiles_guard_trusted_columns
  before update on public.profiles
  for each row execute function public.profiles_guard_trusted_columns();

-- New rows must never arrive pre-verified.
create or replace function public.profiles_guard_insert()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
begin
  if auth.uid() is not null and not public.is_admin(auth.uid()) then
    new.is_verified := false;
    new.is_admin := false;
  end if;
  return new;
end;
$fn$;

drop trigger if exists profiles_guard_insert on public.profiles;
create trigger profiles_guard_insert
  before insert on public.profiles
  for each row execute function public.profiles_guard_insert();

-- ---------------------------------------------------------------------------
-- RPC: admin verification review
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
    -- The approved screenshot becomes the displayed rank.
    update public.profiles
       set is_verified = true,
           rank        = v_row.claimed_rank
     where id = v_row.user_id;
  else
    update public.profiles set is_verified = false where id = v_row.user_id;
  end if;
end;
$fn$;

-- ---------------------------------------------------------------------------
-- RPC: accept a join request
--
-- Atomically flips the response to accepted, finds-or-creates the thread for
-- the post, and adds both users as participants. Done in one SECURITY DEFINER
-- call because the post owner must be able to insert a chat_participants row
-- for somebody other than themselves.
-- ---------------------------------------------------------------------------
create or replace function public.accept_lfg_response(p_response_id uuid)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_resp      public.lfg_responses%rowtype;
  v_post      public.lfg_posts%rowtype;
  v_thread_id uuid;
  v_accepted  int;
begin
  select * into v_resp from public.lfg_responses where id = p_response_id for update;
  if not found then
    raise exception 'Request not found';
  end if;

  select * into v_post from public.lfg_posts where id = v_resp.lfg_post_id for update;
  if v_post.user_id <> auth.uid() then
    raise exception 'Only the person who posted this listing can accept requests';
  end if;

  select id into v_thread_id from public.chat_threads where lfg_post_id = v_post.id;

  if v_resp.status = 'accepted' then
    return v_thread_id;
  end if;
  if v_resp.status = 'declined' then
    raise exception 'This request was already declined';
  end if;

  update public.lfg_responses set status = 'accepted' where id = p_response_id;

  if v_thread_id is null then
    insert into public.chat_threads (lfg_post_id) values (v_post.id) returning id into v_thread_id;
  end if;

  insert into public.chat_participants (thread_id, user_id)
  values (v_thread_id, v_post.user_id)
  on conflict do nothing;

  insert into public.chat_participants (thread_id, user_id)
  values (v_thread_id, v_resp.responder_id)
  on conflict do nothing;

  -- Squad is full: close the listing and give everyone still waiting an answer
  -- rather than leaving them pending forever.
  select count(*) into v_accepted
    from public.lfg_responses
   where lfg_post_id = v_post.id and status = 'accepted';

  if v_accepted >= v_post.players_needed then
    update public.lfg_posts set status = 'filled' where id = v_post.id;
    update public.lfg_responses
       set status = 'declined'
     where lfg_post_id = v_post.id and status = 'pending';
  end if;

  return v_thread_id;
end;
$fn$;

create or replace function public.decline_lfg_response(p_response_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
declare
  v_resp public.lfg_responses%rowtype;
  v_post public.lfg_posts%rowtype;
begin
  select * into v_resp from public.lfg_responses where id = p_response_id for update;
  if not found then
    raise exception 'Request not found';
  end if;

  select * into v_post from public.lfg_posts where id = v_resp.lfg_post_id;
  if v_post.user_id <> auth.uid() then
    raise exception 'Only the person who posted this listing can decline requests';
  end if;
  if v_resp.status <> 'pending' then
    raise exception 'This request has already been answered';
  end if;

  update public.lfg_responses set status = 'declined' where id = p_response_id;
end;
$fn$;

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles            enable row level security;
alter table public.rank_verifications  enable row level security;
alter table public.lfg_posts           enable row level security;
alter table public.lfg_responses       enable row level security;
alter table public.chat_threads        enable row level security;
alter table public.chat_participants   enable row level security;
alter table public.messages            enable row level security;

-- profiles ------------------------------------------------------------------
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles
  for select to authenticated using (true);

drop policy if exists profiles_insert_self on public.profiles;
create policy profiles_insert_self on public.profiles
  for insert to authenticated with check (auth.uid() = id);

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (auth.uid() = id or public.is_admin(auth.uid()))
  with check (auth.uid() = id or public.is_admin(auth.uid()));

-- rank_verifications --------------------------------------------------------
drop policy if exists rank_verifications_select on public.rank_verifications;
create policy rank_verifications_select on public.rank_verifications
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin(auth.uid()));

drop policy if exists rank_verifications_insert_self on public.rank_verifications;
create policy rank_verifications_insert_self on public.rank_verifications
  for insert to authenticated
  with check (user_id = auth.uid() and status = 'pending');

drop policy if exists rank_verifications_update_admin on public.rank_verifications;
create policy rank_verifications_update_admin on public.rank_verifications
  for update to authenticated
  using (public.is_admin(auth.uid()))
  with check (public.is_admin(auth.uid()));

-- lfg_posts -----------------------------------------------------------------
drop policy if exists lfg_posts_select on public.lfg_posts;
create policy lfg_posts_select on public.lfg_posts
  for select to authenticated using (true);

-- Posting requires at least a submitted verification (approval not required).
drop policy if exists lfg_posts_insert_own on public.lfg_posts;
create policy lfg_posts_insert_own on public.lfg_posts
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.rank_verifications v where v.user_id = auth.uid()
    )
  );

drop policy if exists lfg_posts_update_own on public.lfg_posts;
create policy lfg_posts_update_own on public.lfg_posts
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists lfg_posts_delete_own on public.lfg_posts;
create policy lfg_posts_delete_own on public.lfg_posts
  for delete to authenticated using (user_id = auth.uid());

-- lfg_responses -------------------------------------------------------------
drop policy if exists lfg_responses_select on public.lfg_responses;
create policy lfg_responses_select on public.lfg_responses
  for select to authenticated
  using (
    responder_id = auth.uid()
    or exists (
      select 1 from public.lfg_posts p
      where p.id = lfg_post_id and p.user_id = auth.uid()
    )
  );

drop policy if exists lfg_responses_insert_own on public.lfg_responses;
create policy lfg_responses_insert_own on public.lfg_responses
  for insert to authenticated
  with check (
    responder_id = auth.uid()
    and status = 'pending'
    and exists (
      select 1 from public.lfg_posts p
      where p.id = lfg_post_id
        and p.status = 'open'
        and p.user_id <> auth.uid()
    )
  );

drop policy if exists lfg_responses_update_owner on public.lfg_responses;
create policy lfg_responses_update_owner on public.lfg_responses
  for update to authenticated
  using (
    exists (
      select 1 from public.lfg_posts p
      where p.id = lfg_post_id and p.user_id = auth.uid()
    )
  );

-- chat ----------------------------------------------------------------------
drop policy if exists chat_threads_select on public.chat_threads;
create policy chat_threads_select on public.chat_threads
  for select to authenticated
  using (public.is_thread_participant(id, auth.uid()));

drop policy if exists chat_participants_select on public.chat_participants;
create policy chat_participants_select on public.chat_participants
  for select to authenticated
  using (public.is_thread_participant(thread_id, auth.uid()));

drop policy if exists messages_select on public.messages;
create policy messages_select on public.messages
  for select to authenticated
  using (public.is_thread_participant(thread_id, auth.uid()));

drop policy if exists messages_insert on public.messages;
create policy messages_insert on public.messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and public.is_thread_participant(thread_id, auth.uid())
  );

-- ---------------------------------------------------------------------------
-- Grants (RLS still applies on top of these)
-- ---------------------------------------------------------------------------
grant select, insert, update on public.profiles           to authenticated;
grant select, insert         on public.rank_verifications to authenticated;
grant select, insert, update, delete on public.lfg_posts  to authenticated;
grant select, insert, update on public.lfg_responses      to authenticated;
grant select                 on public.chat_threads       to authenticated;
grant select                 on public.chat_participants  to authenticated;
grant select, insert         on public.messages           to authenticated;

-- ---------------------------------------------------------------------------
-- Realtime — chat messages stream to participants (RLS is enforced on the
-- replication stream, so only participants receive a thread's messages).
-- ---------------------------------------------------------------------------
do $$ begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Storage
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- Rank screenshots are private; they are served through short-lived signed
-- URLs to the owner and to the admin reviewing the queue.
insert into storage.buckets (id, name, public)
values ('rank-screenshots', 'rank-screenshots', false)
on conflict (id) do nothing;

drop policy if exists avatars_read on storage.objects;
create policy avatars_read on storage.objects
  for select using (bucket_id = 'avatars');

drop policy if exists avatars_write_own on storage.objects;
create policy avatars_write_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists avatars_update_own on storage.objects;
create policy avatars_update_own on storage.objects
  for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists avatars_delete_own on storage.objects;
create policy avatars_delete_own on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists screenshots_read_own_or_admin on storage.objects;
create policy screenshots_read_own_or_admin on storage.objects
  for select to authenticated
  using (
    bucket_id = 'rank-screenshots'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin(auth.uid())
    )
  );

drop policy if exists screenshots_write_own on storage.objects;
create policy screenshots_write_own on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'rank-screenshots'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
