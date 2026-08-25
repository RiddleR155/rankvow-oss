-- ============================================================================
-- Rankvow MVP — schema, helper functions, RLS, storage
-- Apply in the Supabase SQL editor, or via `supabase db push`.
-- ============================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.platform_type as enum ('PC', 'PlayStation', 'Xbox');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.verification_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.lfg_mode as enum ('ranked', 'casual');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.lfg_status as enum ('open', 'filled', 'expired');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.response_status as enum ('pending', 'accepted', 'declined');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Rank ordering. Ranks are stored as display text ("Platinum III"); this
-- immutable function gives them a sortable index so rank ranges can be
-- filtered in SQL through generated columns.
-- ---------------------------------------------------------------------------
create or replace function public.rank_index(r text)
returns int
language sql
immutable
parallel safe
as $fn$
  select coalesce(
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
  );
$fn$;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id                  uuid primary key references auth.users(id) on delete cascade,
  username            text unique,
  avatar_url          text,
  bio                 text,
  country             text not null default 'Pakistan',
  city                text,
  platform            public.platform_type,
  main_game           text not null default 'Apex Legends',
  rank                text,
  availability_window text,
  language_pref       text[] not null default '{}'::text[],
  mic_available       boolean not null default false,
  is_verified         boolean not null default false,
  is_admin            boolean not null default false,
  created_at          timestamptz not null default now(),
  constraint profiles_username_format
    check (username is null or username ~ '^[A-Za-z0-9_]{3,20}$'),
  constraint profiles_bio_length
    check (bio is null or char_length(bio) <= 300),
  constraint profiles_rank_valid
    check (rank is null or public.rank_index(rank) > 0)
);

create index if not exists profiles_username_idx on public.profiles (lower(username));

-- ---------------------------------------------------------------------------
-- rank_verifications
-- ---------------------------------------------------------------------------
create table if not exists public.rank_verifications (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null references public.profiles(id) on delete cascade,
  screenshot_url text not null,
  claimed_rank   text not null,
  status         public.verification_status not null default 'pending',
  reviewed_by    uuid references public.profiles(id) on delete set null,
  review_note    text,
  submitted_at   timestamptz not null default now(),
  reviewed_at    timestamptz,
  constraint rank_verifications_rank_valid check (public.rank_index(claimed_rank) > 0)
);

create index if not exists rank_verifications_user_idx
  on public.rank_verifications (user_id, submitted_at desc);
create index if not exists rank_verifications_pending_idx
  on public.rank_verifications (submitted_at) where status = 'pending';

-- One pending submission per user at a time.
create unique index if not exists rank_verifications_one_pending_idx
  on public.rank_verifications (user_id) where status = 'pending';

-- ---------------------------------------------------------------------------
-- lfg_posts
-- ---------------------------------------------------------------------------
create table if not exists public.lfg_posts (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles(id) on delete cascade,
  mode            public.lfg_mode not null default 'ranked',
  min_rank        text not null,
  max_rank        text not null,
  min_rank_idx    int generated always as (public.rank_index(min_rank)) stored,
  max_rank_idx    int generated always as (public.rank_index(max_rank)) stored,
  players_needed  int not null default 1,
  mic_required    boolean not null default false,
  availability    text not null default 'Now',
  language_pref   text not null default 'Any',
  note            text,
  status          public.lfg_status not null default 'open',
  created_at      timestamptz not null default now(),
  constraint lfg_posts_players_range check (players_needed between 1 and 2),
  constraint lfg_posts_note_length check (note is null or char_length(note) <= 240),
  constraint lfg_posts_rank_valid check (
    public.rank_index(min_rank) > 0
    and public.rank_index(max_rank) > 0
    and public.rank_index(min_rank) <= public.rank_index(max_rank)
  )
);

create index if not exists lfg_posts_open_idx
  on public.lfg_posts (created_at desc) where status = 'open';
create index if not exists lfg_posts_user_idx on public.lfg_posts (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- lfg_responses
-- ---------------------------------------------------------------------------
create table if not exists public.lfg_responses (
  id           uuid primary key default gen_random_uuid(),
  lfg_post_id  uuid not null references public.lfg_posts(id) on delete cascade,
  responder_id uuid not null references public.profiles(id) on delete cascade,
  status       public.response_status not null default 'pending',
  created_at   timestamptz not null default now(),
  unique (lfg_post_id, responder_id)
);

create index if not exists lfg_responses_post_idx
  on public.lfg_responses (lfg_post_id, created_at desc);
create index if not exists lfg_responses_responder_idx
  on public.lfg_responses (responder_id, created_at desc);

-- ---------------------------------------------------------------------------
-- chat
-- ---------------------------------------------------------------------------
create table if not exists public.chat_threads (
  id          uuid primary key default gen_random_uuid(),
  lfg_post_id uuid references public.lfg_posts(id) on delete set null,
  created_at  timestamptz not null default now()
);

create unique index if not exists chat_threads_lfg_post_idx
  on public.chat_threads (lfg_post_id) where lfg_post_id is not null;

create table if not exists public.chat_participants (
  thread_id uuid not null references public.chat_threads(id) on delete cascade,
  user_id   uuid not null references public.profiles(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (thread_id, user_id)
);

create index if not exists chat_participants_user_idx on public.chat_participants (user_id);

create table if not exists public.messages (
  id         uuid primary key default gen_random_uuid(),
  thread_id  uuid not null references public.chat_threads(id) on delete cascade,
  sender_id  uuid not null references public.profiles(id) on delete cascade,
  content    text not null,
  created_at timestamptz not null default now(),
  constraint messages_content_length check (char_length(content) between 1 and 2000)
);

create index if not exists messages_thread_idx on public.messages (thread_id, created_at);
