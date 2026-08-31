-- ============================================================================
-- Rankvow — blocking and reporting
--
-- The product puts strangers into a private chat. That obliges it to give
-- people a way out and a way to escalate, so this is a launch requirement
-- rather than a feature.
--
-- Blocking is enforced in RLS, not in application code: a blocked player's
-- listings stop being visible, they cannot be sent a join request, and no new
-- messages can pass in either direction. Doing it in the policies means a
-- hand-rolled API call cannot route around it.
--
-- Run after 0006_verification_challenge.sql. Idempotent.
-- ============================================================================

do $$ begin
  create type public.report_reason as enum (
    'harassment', 'cheating', 'fake_rank', 'spam', 'impersonation', 'other'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.report_status as enum ('open', 'actioned', 'dismissed');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Blocks
-- ---------------------------------------------------------------------------
create table if not exists public.blocks (
  blocker_id uuid not null references public.profiles(id) on delete cascade,
  blocked_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  constraint blocks_not_self check (blocker_id <> blocked_id)
);

create index if not exists blocks_blocked_idx on public.blocks (blocked_id);

alter table public.blocks enable row level security;

drop policy if exists blocks_select_own on public.blocks;
create policy blocks_select_own on public.blocks
  for select to authenticated using (blocker_id = auth.uid());

drop policy if exists blocks_insert_own on public.blocks;
create policy blocks_insert_own on public.blocks
  for insert to authenticated with check (blocker_id = auth.uid());

drop policy if exists blocks_delete_own on public.blocks;
create policy blocks_delete_own on public.blocks
  for delete to authenticated using (blocker_id = auth.uid());

grant select, insert, delete on public.blocks to authenticated;

/**
 * Blocking is deliberately symmetric in its effect: once either side blocks,
 * neither sees the other. A one-way block would leave the blocked person able
 * to keep watching, which is not what anyone means by "block".
 *
 * SECURITY DEFINER so it can see rows on both sides of the relationship.
 */
create or replace function public.is_blocked(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select exists (
    select 1 from public.blocks
     where (blocker_id = a and blocked_id = b)
        or (blocker_id = b and blocked_id = a)
  );
$fn$;

/** True when any other member of a thread is blocked from `uid`. */
create or replace function public.thread_has_block(tid uuid, uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select exists (
    select 1
      from public.chat_participants cp
     where cp.thread_id = tid
       and cp.user_id <> uid
       and public.is_blocked(uid, cp.user_id)
  );
$fn$;

-- ---------------------------------------------------------------------------
-- Reports
-- ---------------------------------------------------------------------------
create table if not exists public.reports (
  id           uuid primary key default gen_random_uuid(),
  reporter_id  uuid not null references public.profiles(id) on delete cascade,
  reported_id  uuid not null references public.profiles(id) on delete cascade,
  reason       public.report_reason not null,
  detail       text,
  context      text,
  status       public.report_status not null default 'open',
  reviewed_by  uuid references public.profiles(id) on delete set null,
  review_note  text,
  created_at   timestamptz not null default now(),
  reviewed_at  timestamptz,
  constraint reports_not_self check (reporter_id <> reported_id),
  constraint reports_detail_length check (detail is null or char_length(detail) <= 600)
);

-- One open report per pair, so a grudge cannot be turned into a flood.
create unique index if not exists reports_one_open_per_pair_idx
  on public.reports (reporter_id, reported_id) where status = 'open';

create index if not exists reports_open_idx
  on public.reports (created_at) where status = 'open';

alter table public.reports enable row level security;

drop policy if exists reports_select_own_or_admin on public.reports;
create policy reports_select_own_or_admin on public.reports
  for select to authenticated
  using (reporter_id = auth.uid() or public.is_admin(auth.uid()));

drop policy if exists reports_insert_own on public.reports;
create policy reports_insert_own on public.reports
  for insert to authenticated
  with check (reporter_id = auth.uid() and status = 'open');

drop policy if exists reports_update_admin on public.reports;
create policy reports_update_admin on public.reports
  for update to authenticated
  using (public.is_admin(auth.uid())) with check (public.is_admin(auth.uid()));

grant select, insert on public.reports to authenticated;
grant update on public.reports to authenticated;

/** Admin closes a report. Kept as an RPC so the write stays atomic. */
create or replace function public.review_report(
  p_report_id uuid,
  p_status public.report_status,
  p_note text default null
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $fn$
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Only an admin can review reports';
  end if;
  if p_status = 'open' then
    raise exception 'Pick an outcome';
  end if;

  update public.reports
     set status = p_status,
         reviewed_by = auth.uid(),
         reviewed_at = now(),
         review_note = p_note
   where id = p_report_id and status = 'open';
end;
$fn$;

-- ---------------------------------------------------------------------------
-- Teach the existing policies about blocks
-- ---------------------------------------------------------------------------

-- Blocked players' listings disappear from Browse entirely.
drop policy if exists lfg_posts_select on public.lfg_posts;
create policy lfg_posts_select on public.lfg_posts
  for select to authenticated
  using (not public.is_blocked(auth.uid(), user_id));

-- ...and cannot be joined, even with a post id in hand.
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
        and not public.is_blocked(auth.uid(), p.user_id)
    )
  );

-- No new messages pass in either direction once a block exists.
drop policy if exists messages_insert on public.messages;
create policy messages_insert on public.messages
  for insert to authenticated
  with check (
    sender_id = auth.uid()
    and public.is_thread_participant(thread_id, auth.uid())
    and not public.thread_has_block(thread_id, auth.uid())
  );
