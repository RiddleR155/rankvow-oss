-- ============================================================================
-- Rankvow — contact handles, revealed only after a match
--
-- Swapping Discord/Steam/in-game names is the step every squad actually needs,
-- and typing it out every time is exactly the friction that leaves LFG posts
-- unanswered. So handles live on the profile and can be shared into a chat in
-- one tap.
--
-- They are NOT public. A handle is visible to its owner and to people who
-- share a chat thread with them — i.e. somebody whose request was accepted.
-- Putting them on the public profile would hand a scraper a contact list, and
-- that is a real problem for anybody who would rather not be messaged by
-- strangers.
--
-- They live in their own table because RLS is row-level: hiding some columns
-- of `profiles` from some viewers is not something a policy can express.
--
-- Run after 0007_safety.sql. Idempotent.
-- ============================================================================

create table if not exists public.player_handles (
  user_id    uuid primary key references public.profiles(id) on delete cascade,
  discord    text,
  steam      text,
  apex_ign   text,
  tekken_ign text,
  updated_at timestamptz not null default now(),
  constraint player_handles_lengths check (
    coalesce(char_length(discord), 0) <= 64
    and coalesce(char_length(steam), 0) <= 120
    and coalesce(char_length(apex_ign), 0) <= 64
    and coalesce(char_length(tekken_ign), 0) <= 64
  )
);

alter table public.player_handles enable row level security;

/**
 * Do these two players share a chat thread?
 *
 * That is the moment contact details become appropriate: one of them accepted
 * the other. SECURITY DEFINER so it can read participation rows for both
 * sides without recursing through chat_participants' own policy.
 */
create or replace function public.shares_thread(a uuid, b uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $fn$
  select exists (
    select 1
      from public.chat_participants x
      join public.chat_participants y on y.thread_id = x.thread_id
     where x.user_id = a
       and y.user_id = b
       and a <> b
  );
$fn$;

drop policy if exists player_handles_select on public.player_handles;
create policy player_handles_select on public.player_handles
  for select to authenticated
  using (
    user_id = auth.uid()
    or (
      public.shares_thread(auth.uid(), user_id)
      -- A block cuts off contact details along with everything else.
      and not public.is_blocked(auth.uid(), user_id)
    )
  );

drop policy if exists player_handles_write_own on public.player_handles;
create policy player_handles_write_own on public.player_handles
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists player_handles_update_own on public.player_handles;
create policy player_handles_update_own on public.player_handles
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

grant select, insert, update on public.player_handles to authenticated;
