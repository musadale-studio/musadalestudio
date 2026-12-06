-- =============================================================================
-- Baseline schema (reconstructed 2026-11-30 during repo-clean)
--
-- The live project was built from ad-hoc SQL scripts (now in supabase/legacy-sql/),
-- so the timestamped migrations alone could not recreate the database. This file
-- recreates everything the later migrations and the app expect, so a fresh local
-- database (`npm run db:start`) matches production.
--
-- Every statement is idempotent (IF NOT EXISTS / OR REPLACE / DROP ... IF EXISTS).
-- On the LIVE project, don't run it: mark it as already applied instead:
--   npx supabase migration repair --status applied 20260301000000
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;
create extension if not exists pg_cron;

-- ---------------------------------------------------------------------------
-- Profiles (one row per auth user, created by trigger on sign-up)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text unique not null,
  muse_name text not null default '',
  photo_url text,
  bio text,
  bio_cta_text text,
  bio_cta_url text,
  location text,
  social_links jsonb default '{}'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can view all profiles" on public.profiles;
drop policy if exists "Users can update own profile" on public.profiles;
drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can view all profiles" on public.profiles for select using (true);
create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "Users can insert own profile" on public.profiles
  for insert with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, muse_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'muse_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- ---------------------------------------------------------------------------
-- Follows
-- ---------------------------------------------------------------------------
create table if not exists public.follows (
  id uuid primary key default gen_random_uuid(),
  follower_id uuid not null references public.profiles (id) on delete cascade,
  following_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz default now(),
  unique (follower_id, following_id),
  check (follower_id <> following_id)
);
create index if not exists idx_follows_follower on public.follows (follower_id);
create index if not exists idx_follows_following on public.follows (following_id);

alter table public.follows enable row level security;

drop policy if exists "Users can view all follows" on public.follows;
drop policy if exists "Users can follow others" on public.follows;
drop policy if exists "Users can unfollow" on public.follows;
create policy "Users can view all follows" on public.follows for select using (true);
create policy "Users can follow others" on public.follows for insert with check (auth.uid() = follower_id);
create policy "Users can unfollow" on public.follows for delete using (auth.uid() = follower_id);

-- ---------------------------------------------------------------------------
-- Projects (projects and clusters share this table; is_cluster marks clusters)
-- Policies are created by 20260310025156 and replaced by the hardening migration.
-- ---------------------------------------------------------------------------
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  description text,
  status text default 'planning',
  thumbnail text,
  banner_url text,
  is_cluster boolean not null default false,
  is_private boolean not null default false,
  parent_id uuid references public.projects (id) on delete set null,
  deleted_at timestamptz,
  primary_medium text,
  secondary_medium text[] default array[]::text[],
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
create index if not exists idx_projects_user on public.projects (user_id);
create index if not exists idx_projects_parent on public.projects (parent_id);

alter table public.projects enable row level security;

drop trigger if exists projects_updated_at on public.projects;
create trigger projects_updated_at
  before update on public.projects
  for each row execute function public.handle_updated_at();

-- ---------------------------------------------------------------------------
-- Helper functions used by the app
-- ---------------------------------------------------------------------------
create or replace function public.get_follower_count(profile_id uuid)
returns integer language sql stable security definer set search_path = public as $$
  select count(*)::int from public.follows where following_id = profile_id;
$$;

create or replace function public.get_following_count(profile_id uuid)
returns integer language sql stable security definer set search_path = public as $$
  select count(*)::int from public.follows where follower_id = profile_id;
$$;

create or replace function public.get_projects_count(profile_id uuid)
returns integer language sql stable security definer set search_path = public as $$
  select count(*)::int from public.projects where user_id = profile_id;
$$;

create or replace function public.is_following(follower uuid, following uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.follows where follower_id = follower and following_id = following);
$$;

create or replace function public.search_users_by_muse_name(search_query text)
returns table (id uuid, muse_name text, photo_url text)
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;

  return query
  select p.id, p.muse_name, p.photo_url
  from public.profiles p
  where length(trim(search_query)) > 0
    and p.muse_name ilike '%' || search_query || '%'
  order by
    case
      when lower(p.muse_name) = lower(search_query) then 0
      when lower(p.muse_name) like lower(search_query) || '%' then 1
      else 2
    end,
    p.muse_name
  limit 10;
end;
$$;
grant execute on function public.search_users_by_muse_name(text) to authenticated;

-- ---------------------------------------------------------------------------
-- Admin password (second factor for /admin). Hash with bcrypt.
-- ---------------------------------------------------------------------------
create table if not exists public.admin_credentials (
  id uuid primary key default gen_random_uuid(),
  admin_email text unique not null,
  password_hash text not null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);
alter table public.admin_credentials enable row level security;
drop policy if exists "Admin credentials access via RPC only" on public.admin_credentials;
create policy "Admin credentials access via RPC only" on public.admin_credentials for all using (false);

create or replace function public.verify_admin_password(user_email text, plain_password text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  stored_hash text;
begin
  select password_hash into stored_hash from public.admin_credentials where admin_email = user_email;
  if stored_hash is null then
    return false;
  end if;
  return crypt(plain_password, stored_hash) = stored_hash;
end;
$$;
grant execute on function public.verify_admin_password(text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- CMS (homepage sections edited from /admin). Write policies: hardening migration.
-- ---------------------------------------------------------------------------
create table if not exists public.website_pages (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null
);

create table if not exists public.website_sections (
  id uuid primary key default gen_random_uuid(),
  page_id uuid not null references public.website_pages (id) on delete cascade,
  title text not null default '',
  content text not null default '',
  image_urls text[] not null default array[]::text[],
  alignment text not null default 'left' check (alignment in ('left', 'center', 'right')),
  order_index integer not null default 0
);

alter table public.website_pages enable row level security;
alter table public.website_sections enable row level security;

drop policy if exists "Enable read access for all users" on public.website_pages;
drop policy if exists "Enable read access for all users" on public.website_sections;
create policy "Enable read access for all users" on public.website_pages for select using (true);
create policy "Enable read access for all users" on public.website_sections for select using (true);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'website_sections'
  ) then
    alter publication supabase_realtime add table public.website_sections;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- Storage: profile photos bucket (project-assets bucket: 20260313000000)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('profile-photos', 'profile-photos', true)
on conflict (id) do nothing;

drop policy if exists "Authenticated users can upload profile photos" on storage.objects;
drop policy if exists "Anyone can view profile photos" on storage.objects;
drop policy if exists "Users can update profile photos" on storage.objects;
drop policy if exists "Users can delete profile photos" on storage.objects;
create policy "Authenticated users can upload profile photos" on storage.objects
  for insert to authenticated with check (bucket_id = 'profile-photos');
create policy "Anyone can view profile photos" on storage.objects
  for select using (bucket_id = 'profile-photos');
create policy "Users can update profile photos" on storage.objects
  for update to authenticated using (bucket_id = 'profile-photos' and auth.uid() = owner);
create policy "Users can delete profile photos" on storage.objects
  for delete to authenticated using (bucket_id = 'profile-photos' and auth.uid() = owner);
