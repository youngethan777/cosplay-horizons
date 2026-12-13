-- Cosplay Horizons V2 migration: accounts, profiles, Armory, articles,
-- group photos, account messages, claims, Photo Flares, badges data.
-- Run this in: Supabase Dashboard, SQL Editor, New query, paste, Run.
-- Run it BEFORE deploying the V2 code. The V2 code reads the new
-- columns defensively, but writes will fail until this has run.
-- Also see V2_DEPLOY_NOTES.md for the dashboard steps (Auth settings).

create extension if not exists "pgcrypto";

-- ------------------------------------------------------------- cosplays
alter table public.cosplays
  add column if not exists owner_id uuid,
  add column if not exists description text,
  add column if not exists is_oc boolean not null default false,
  add column if not exists flare_first boolean not null default false,
  add column if not exists flare_favorite boolean not null default false,
  add column if not exists pending_changes jsonb,
  add column if not exists post_check_status text not null default 'not_required',
  add column if not exists deleted_at timestamptz;

alter table public.cosplays
  drop constraint if exists cosplays_post_check_status_check;
alter table public.cosplays
  add constraint cosplays_post_check_status_check
  check (post_check_status in ('not_required', 'pending', 'passed', 'failed'));

create index if not exists cosplays_owner_idx on public.cosplays (owner_id);
create index if not exists cosplays_event_idx on public.cosplays (lower(event));

-- ------------------------------------------------------------ submissions
alter table public.submissions
  add column if not exists owner_id uuid,
  add column if not exists description text,
  add column if not exists is_oc boolean not null default false;

create index if not exists submissions_owner_idx on public.submissions (owner_id);

-- --------------------------------------------------------------- profiles
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique,
  slug text not null unique,
  display_name text not null,
  social_url text,
  social_platform text,
  bio text,
  avatar_url text,
  banner_url text,
  profile_public boolean not null default true,
  claim_code text,
  claim_code_expires_at timestamptz,
  claim_verified_at timestamptz,
  most_cosplayed_off boolean not null default false,
  most_recent_off boolean not null default false,
  deleted_at timestamptz,
  deletion_mode text check (deletion_mode in ('leave', 'delete-all')),
  created_at timestamptz not null default now()
);

create index if not exists profiles_slug_idx on public.profiles (slug);
create index if not exists profiles_social_url_idx on public.profiles (lower(social_url));

-- Ownership links, added after profiles exists.
alter table public.cosplays
  drop constraint if exists cosplays_owner_fk;
alter table public.cosplays
  add constraint cosplays_owner_fk
  foreign key (owner_id) references public.profiles(id) on delete set null;

alter table public.submissions
  drop constraint if exists submissions_owner_fk;
alter table public.submissions
  add constraint submissions_owner_fk
  foreign key (owner_id) references public.profiles(id) on delete set null;

-- --------------------------------------------------------- account_messages
create table if not exists public.account_messages (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'system',
  subject text not null,
  body text not null,
  related_cosplay_id integer references public.cosplays(id) on delete set null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists account_messages_profile_idx
  on public.account_messages (profile_id, created_at desc);

-- ----------------------------------------------------------- claim_requests
create table if not exists public.claim_requests (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  social_url text not null,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'contested', 'rejected')),
  note text,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create index if not exists claim_requests_status_idx on public.claim_requests (status);

-- ------------------------------------------------------------- group_photos
create table if not exists public.group_photos (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  photo_url text not null,
  caption text,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists group_photos_profile_idx on public.group_photos (profile_id);

-- -------------------------------------------------------------- armory_posts
create table if not exists public.armory_posts (
  id bigint generated always as identity primary key,
  profile_id uuid references public.profiles(id) on delete set null,
  cosplayer text not null,
  prop_name text not null,
  prop_type text not null check (prop_type in ('weapon', 'armor', 'mask', 'accessory')),
  character text,
  series text,
  cosplay_id integer references public.cosplays(id) on delete set null,
  photo_urls text[] not null default '{}',
  description text,
  status text not null default 'approved' check (status in ('approved', 'hidden')),
  post_check_status text not null default 'pending'
    check (post_check_status in ('not_required', 'pending', 'passed', 'failed')),
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists armory_posts_profile_idx on public.armory_posts (profile_id);
create index if not exists armory_posts_prop_idx on public.armory_posts (lower(prop_name));

-- ----------------------------------------------------------------- articles
create table if not exists public.articles (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  status text not null default 'published' check (status in ('published', 'hidden')),
  deleted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists articles_profile_idx on public.articles (profile_id);

-- --------------------------------------------------------------------- RLS
alter table public.profiles enable row level security;
alter table public.account_messages enable row level security;
alter table public.claim_requests enable row level security;
alter table public.group_photos enable row level security;
alter table public.armory_posts enable row level security;
alter table public.articles enable row level security;

-- Public can read public, non deleted profiles (for profile pages, the
-- A to Z index, and search). Account only data stays server side: all
-- writes go through the API routes with the service role key.
drop policy if exists "Public can read public profiles" on public.profiles;
create policy "Public can read public profiles"
  on public.profiles for select
  using (profile_public = true and deleted_at is null);

-- Group photos are visible to profile visitors.
drop policy if exists "Public can read group photos" on public.group_photos;
create policy "Public can read group photos"
  on public.group_photos for select
  using (deleted_at is null);

-- Armory posts are public once approved.
drop policy if exists "Public can read approved armory posts" on public.armory_posts;
create policy "Public can read approved armory posts"
  on public.armory_posts for select
  using (status = 'approved' and deleted_at is null);

-- Articles are public once published.
drop policy if exists "Public can read published articles" on public.articles;
create policy "Public can read published articles"
  on public.articles for select
  using (status = 'published' and deleted_at is null);

-- account_messages and claim_requests get NO public policies on
-- purpose: only the service role (server API routes) can touch them.

-- ------------------------------------------------------------- seed fixups
-- Ray Cro Glamor is an original character (Ethan, Dec 2026).
update public.cosplays set is_oc = true where character = 'Ray Cro Glamor';
update public.submissions set is_oc = true where character = 'Ray Cro Glamor';

-- ------------------------------------------------------------------ storage
-- No new bucket is needed. V2 uploads reuse the existing public
-- cosplay-photos bucket with these prefixes:
--   submissions/   guest and account cosplay photos (as in V1)
--   avatars/       profile pictures
--   banners/       profile banners
--   group-photos/  group photo albums
--   armory/        Armory prop photos
