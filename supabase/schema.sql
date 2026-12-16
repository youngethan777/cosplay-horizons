-- Cosplay Horizons — Supabase schema
-- Run this in: Supabase Dashboard → SQL Editor → New query → paste → Run
-- Then run supabase/seed.sql in the same way.
-- Then create the storage bucket (see bottom of this file).

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------- cosplays
-- Ids come from a sequence (Dec 15, 2026), never assigned by app code.
create sequence if not exists public.cosplays_id_seq;
create table if not exists public.cosplays (
  id integer primary key default nextval('public.cosplays_id_seq'),
  character text not null,
  -- v1.1 follow-up: wide category, e.g. 'Trails'; series is the specific series.
  main_series text,
  series text not null,
  cosplayer text not null,
  cosplayer_handle text not null default '',
  instagram_url text not null default '',
  event text,
  date text,
  photographer text,
  photographer_url text,
  photo_url text,
  -- v1.1: all photos, first = cover. photo_url is kept as the cover.
  photo_urls text[] not null default '{}',
  variant_type text not null default 'traditional' check (variant_type in ('traditional', 'christmas', 'halloween', 'other')),
  variant_label text,
  has_photo boolean not null default false,
  is_favorite boolean not null default false,
  is_first_cosplay boolean not null default false,
  notes text,
  -- V2: ownership and public description. notes stays internal.
  owner_id uuid,
  description text,
  is_oc boolean not null default false,
  flare_first boolean not null default false,
  flare_favorite boolean not null default false,
  pending_changes jsonb,
  post_check_status text not null default 'not_required'
    check (post_check_status in ('not_required', 'pending', 'passed', 'failed')),
  deleted_at timestamptz,
  status text not null default 'approved' check (status in ('approved', 'pending', 'hidden')),
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------- submissions
create table if not exists public.submissions (
  id uuid primary key default gen_random_uuid(),
  character text not null,
  main_series text,
  series text not null,
  cosplayer text not null,
  instagram_url text,
  event text,
  date text,
  photographer text,
  photographer_url text,
  photo_path text,
  photo_file_name text,
  -- v1.1: all uploaded photos, first = cover; names in the same order.
  photo_paths text[] not null default '{}',
  photo_file_names text[] not null default '{}',
  variant_type text not null default 'traditional' check (variant_type in ('traditional', 'christmas', 'halloween', 'other')),
  variant_label text,
  -- v1.1 follow-up: submitter confirmed the character has no last name.
  no_last_name boolean not null default false,
  -- V2: public description, original character flag, account owner.
  description text,
  is_oc boolean not null default false,
  owner_id uuid,
  consent boolean not null default false,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

-- -------------------------------------------------------- takedown_requests
create table if not exists public.takedown_requests (
  id uuid primary key default gen_random_uuid(),
  cosplay_id integer references public.cosplays(id) on delete set null,
  character text,
  requester_name text not null,
  contact text not null,
  reason text not null,
  status text not null default 'open' check (status in ('open', 'actioned', 'declined')),
  created_at timestamptz not null default now()
);

-- --------------------------------------------------------------- profiles
-- V2 accounts. The login itself lives in Supabase Auth (auth.users);
-- this row is the public cosplayer profile tied to one auth user.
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

-- Ownership foreign keys, added now that profiles exists.
alter table public.cosplays
  add constraint cosplays_owner_fk
  foreign key (owner_id) references public.profiles(id) on delete set null;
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

-- ------------------------------------------------------------- group_photos
create table if not exists public.group_photos (
  id bigint generated always as identity primary key,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  photo_url text not null,
  caption text,
  deleted_at timestamptz,
  created_at timestamptz not null default now()
);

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

-- --------------------------------------------------------------------- RLS
alter table public.cosplays enable row level security;
alter table public.submissions enable row level security;
alter table public.takedown_requests enable row level security;
alter table public.profiles enable row level security;
alter table public.account_messages enable row level security;
alter table public.claim_requests enable row level security;
alter table public.group_photos enable row level security;
alter table public.armory_posts enable row level security;
alter table public.articles enable row level security;

-- Anyone can read APPROVED cosplays. Nothing else is public.
drop policy if exists "Public can read approved cosplays" on public.cosplays;
create policy "Public can read approved cosplays"
  on public.cosplays for select
  using (status = 'approved');

-- Anyone can submit a cosplay or a takedown request (insert only).
-- They cannot read, update, or delete other people's submissions/requests.
drop policy if exists "Anyone can insert submissions" on public.submissions;
create policy "Anyone can insert submissions"
  on public.submissions for insert
  with check (true);

drop policy if exists "Anyone can insert takedown requests" on public.takedown_requests;
create policy "Anyone can insert takedown requests"
  on public.takedown_requests for insert
  with check (true);

-- V2 public reads. Writes for all V2 tables go through the server API
-- routes with the service role key; account_messages and
-- claim_requests intentionally have no public policies at all.
drop policy if exists "Public can read public profiles" on public.profiles;
create policy "Public can read public profiles"
  on public.profiles for select
  using (profile_public = true and deleted_at is null);

drop policy if exists "Public can read group photos" on public.group_photos;
create policy "Public can read group photos"
  on public.group_photos for select
  using (deleted_at is null);

drop policy if exists "Public can read approved armory posts" on public.armory_posts;
create policy "Public can read approved armory posts"
  on public.armory_posts for select
  using (status = 'approved' and deleted_at is null);

drop policy if exists "Public can read published articles" on public.articles;
create policy "Public can read published articles"
  on public.articles for select
  using (status = 'published' and deleted_at is null);

-- The service_role key (used only by the server API routes) bypasses RLS,
-- so Ethan can review/approve submissions in the Supabase dashboard
-- (Table Editor) without extra policies. Do NOT put the service_role key
-- in the browser or in NEXT_PUBLIC_* variables.

-- ------------------------------------------------------------------ indexes
create index if not exists cosplays_character_idx on public.cosplays (lower(character));
create index if not exists cosplays_cosplayer_idx on public.cosplays (lower(cosplayer));
create index if not exists cosplays_series_idx on public.cosplays (series);
create index if not exists cosplays_main_series_idx on public.cosplays (main_series);
create index if not exists cosplays_variant_type_idx on public.cosplays (variant_type);
create index if not exists submissions_variant_type_idx on public.submissions (variant_type);
create index if not exists submissions_status_idx on public.submissions (status);
create index if not exists takedowns_status_idx on public.takedown_requests (status);
create index if not exists cosplays_owner_idx on public.cosplays (owner_id);
create index if not exists cosplays_event_idx on public.cosplays (lower(event));
create index if not exists submissions_owner_idx on public.submissions (owner_id);
create index if not exists profiles_slug_idx on public.profiles (slug);
create index if not exists profiles_social_url_idx on public.profiles (lower(social_url));
create index if not exists account_messages_profile_idx on public.account_messages (profile_id, created_at desc);
create index if not exists claim_requests_status_idx on public.claim_requests (status);
create index if not exists group_photos_profile_idx on public.group_photos (profile_id);
create index if not exists armory_posts_profile_idx on public.armory_posts (profile_id);
create index if not exists armory_posts_prop_idx on public.armory_posts (lower(prop_name));
create index if not exists articles_profile_idx on public.articles (profile_id);

-- ------------------------------------------------------------------- storage
-- Create the bucket in the Dashboard (Storage → New bucket):
--   Name: cosplay-photos
--   Public bucket: ON  (photos are meant to be viewed publicly)
--   File size limit: 8 MB
--   Allowed MIME types: image/jpeg, image/png, image/webp, image/gif
-- Or run this in SQL (bucket creation via SQL needs the storage schema):
--   insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
--   values ('cosplay-photos', 'cosplay-photos', true, 8388608,
--           array['image/jpeg','image/png','image/webp','image/gif'])
--   on conflict (id) do nothing;
-- Storage policies (public read, upload only via the server API route
-- which uses the service_role key and bypasses storage RLS):
--   In Storage → Policies for cosplay-photos, add:
--   SELECT: true (public read)
--   INSERT / UPDATE / DELETE: only service_role (leave no anon policy)
