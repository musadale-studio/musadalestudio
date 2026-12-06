-- =============================================================================
-- mesh.muses — APPLY TO LIVE (one-time). Generated 2026-12-06 from supabase/migrations.
--
-- WHERE: Supabase Dashboard -> your Musadale project -> SQL Editor -> New query
--        -> paste this whole file -> Run.
--
-- WHAT IT DOES (all-or-nothing: if any line fails, nothing changes):
--   1. Removes the OLD access rules on projects, collaborators, assets, homepage
--      content and image storage (whatever names they had).
--   2. Applies the 4 new migrations:
--        schema_gaps        one missing column
--        security_hardening admin-only homepage edits, private projects, no self-admin
--        review_fixes       no project takeover, upload folders restricted
--        admin_mfa          admin = passkey/authenticator; DELETES the old admin password
--   3. Re-creates the complete, correct set of access rules.
--   4. Shows a short report at the end.
--
-- Safe to run twice. Does not delete any user, project, image or profile.
-- =============================================================================

begin;

-- ---------------------------------------------------------------------------
-- 1. Remove old access rules (names differ between hand-built databases)
-- ---------------------------------------------------------------------------
do $$
declare
  p record;
begin
  -- every rule on these tables is re-created below
  for p in
    select schemaname, tablename, policyname
      from pg_policies
     where schemaname = 'public'
       and tablename in ('projects', 'project_members', 'project_assets', 'website_pages', 'website_sections')
  loop
    execute format('drop policy if exists %I on %I.%I', p.policyname, p.schemaname, p.tablename);
  end loop;

  -- storage rules for this app's two buckets only (other buckets untouched)
  for p in
    select policyname
      from pg_policies
     where schemaname = 'storage' and tablename = 'objects'
       and (coalesce(qual, '') || coalesce(with_check, '')) ~ '(project-assets|profile-photos)'
  loop
    execute format('drop policy if exists %I on storage.objects', p.policyname);
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- 1b. Remove older versions of the helper functions this file re-creates.
--     A hand-built database may already have them with different input names
--     (e.g. is_project_member(pid uuid)), which CREATE OR REPLACE can't change.
--     No CASCADE: if something else still depends on one, this stops with an
--     error and nothing is changed.
-- ---------------------------------------------------------------------------
do $$
declare
  f record;
begin
  for f in
    select p.oid::regprocedure as signature
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.proname in (
         'is_project_owner', 'is_project_member', 'is_project_public',
         'can_upload_project_asset', 'verify_admin_password'
       )
  loop
    execute format('drop function if exists %s', f.signature);
  end loop;

  -- zero-argument admin checks: only replaced in place unless the old one
  -- returns something other than boolean (CREATE OR REPLACE can't change that)
  for f in
    select p.oid::regprocedure as signature
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.proname in ('is_admin', 'is_admin_account')
       and p.pronargs = 0
       and p.prorettype <> 'boolean'::regtype
  loop
    execute format('drop function if exists %s', f.signature);
  end loop;
end;
$$;

-- ===========================================================================
-- 2. 20261129000000_schema_gaps.sql
-- ===========================================================================
-- Columns the app uses that no earlier migration created (found during repo-clean).
alter table public.project_assets add column if not exists thumbnail_url text;

notify pgrst, 'reload schema';

-- ===========================================================================
-- 2. 20261130000000_security_hardening.sql
-- ===========================================================================
-- =============================================================================
-- Security hardening (repo-clean audit, 2026-11-30) — see CLAUDE-REF/repo-clean.md
--
-- Apply in the Supabase SQL editor (or `npx supabase db push`). Safe to re-run.
-- After applying, grant yourself admin:
--   update public.profiles set is_admin = true where email = '<your admin email>';
-- =============================================================================

-- 1. Admin role ---------------------------------------------------------------
alter table public.profiles add column if not exists is_admin boolean not null default false;

-- Users can update/insert their own profile row; make sure they cannot make
-- themselves admin. SECURITY INVOKER on purpose: the check must see the API
-- caller's role (anon/authenticated), not the function owner's. Changes made
-- from the SQL editor / service role (no end-user JWT) are allowed.
create or replace function public.prevent_self_admin_escalation()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if coalesce(auth.role(), '') in ('anon', 'authenticated')
     and (
       (tg_op = 'INSERT' and new.is_admin)
       or (tg_op = 'UPDATE' and new.is_admin is distinct from old.is_admin)
     ) then
    raise exception 'is_admin can only be changed by the database owner'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists profiles_prevent_self_admin on public.profiles;
create trigger profiles_prevent_self_admin
  before insert or update on public.profiles
  for each row execute function public.prevent_self_admin_escalation();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false);
$$;

grant execute on function public.is_admin() to anon, authenticated;

-- 2. CMS tables: public read, admin-only write (C1) ----------------------------
alter table public.website_pages enable row level security;
alter table public.website_sections enable row level security;

drop policy if exists "Enable insert for all users" on public.website_pages;
drop policy if exists "Enable update for all users" on public.website_pages;
drop policy if exists "Enable delete for all users" on public.website_pages;
drop policy if exists "Enable insert for all users" on public.website_sections;
drop policy if exists "Enable update for all users" on public.website_sections;
drop policy if exists "Enable delete for all users" on public.website_sections;
drop policy if exists "Admins can write pages" on public.website_pages;
drop policy if exists "Admins can write sections" on public.website_sections;

-- (keeps the existing "Enable read access for all users" SELECT policies)
create policy "Admins can write pages" on public.website_pages
  for all using (public.is_admin()) with check (public.is_admin());
create policy "Admins can write sections" on public.website_sections
  for all using (public.is_admin()) with check (public.is_admin());

-- 3. Projects visibility (C2) + RLS recursion fix ---------------------------
-- Rule (mirrors src/lib/projects.ts#isProjectPublic): planning = private;
-- ongoing / out_for_call / completed = public. Deleted (recycle bin) = owner only.
--
-- The old policies on projects and project_members referenced each other (and
-- project_members referenced itself), which Postgres can reject with
-- "infinite recursion detected in policy". These SECURITY DEFINER helpers read
-- the tables without re-entering RLS, so policies can use them safely.

create or replace function public.is_project_owner(p_project_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.projects where id = p_project_id and user_id = auth.uid());
$$;

create or replace function public.is_project_member(p_project_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.project_members where project_id = p_project_id and user_id = auth.uid());
$$;

create or replace function public.is_project_public(p_project_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.projects
    where id = p_project_id and deleted_at is null and status in ('ongoing', 'out_for_call', 'completed')
  );
$$;

grant execute on function public.is_project_owner(uuid) to anon, authenticated;
grant execute on function public.is_project_member(uuid) to anon, authenticated;
grant execute on function public.is_project_public(uuid) to anon, authenticated;

-- projects
drop policy if exists "Users can view all projects" on public.projects;
drop policy if exists "Anyone can view projects" on public.projects;
drop policy if exists "Public can view completed/out_for_call, owners/collabs view all" on public.projects;
drop policy if exists "Public projects visible, owners/collabs view all" on public.projects;
drop policy if exists "Owners and collaborators can update projects" on public.projects;
drop policy if exists "Users can update own projects" on public.projects;

create policy "Public projects visible, owners/collabs view all" on public.projects
  for select using (
    auth.uid() = user_id
    or public.is_project_member(id)
    or (deleted_at is null and status in ('ongoing', 'out_for_call', 'completed'))
  );

create policy "Owners and collaborators can update projects" on public.projects
  for update using (auth.uid() = user_id or public.is_project_member(id));

-- project_members
drop policy if exists "Members can view project members" on public.project_members;
drop policy if exists "Project owners can manage members" on public.project_members;

create policy "Members can view project members" on public.project_members
  for select using (
    user_id = auth.uid()
    or public.is_project_owner(project_id)
    or public.is_project_member(project_id)
    or public.is_project_public(project_id)
  );

create policy "Project owners can manage members" on public.project_members
  for all using (public.is_project_owner(project_id)) with check (public.is_project_owner(project_id));

-- project_assets follow their project
drop policy if exists "Public can view assets of public projects, owners view all" on public.project_assets;
drop policy if exists "Owners and collaborators can manage assets" on public.project_assets;

create policy "Public can view assets of public projects, owners view all" on public.project_assets
  for select using (
    public.is_project_owner(project_id)
    or public.is_project_member(project_id)
    or public.is_project_public(project_id)
  );

create policy "Owners and collaborators can manage assets" on public.project_assets
  for all
  using (public.is_project_owner(project_id) or public.is_project_member(project_id))
  with check (public.is_project_owner(project_id) or public.is_project_member(project_id));

notify pgrst, 'reload schema';

-- ===========================================================================
-- 2. 20261201000000_review_fixes.sql
-- ===========================================================================
-- =============================================================================
-- Review fixes (2026-11-30) — see CLAUDE-REF/repo-clean.md R1, R4, R5.
-- Idempotent. Apply after 20261130000000_security_hardening.sql.
-- =============================================================================

-- R1. Nobody but the database owner can change who owns a project. ------------
-- (A collaborator could previously PATCH projects.user_id and take it over.)
-- SECURITY INVOKER so auth.role() reflects the API caller.
create or replace function public.prevent_project_owner_change()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  if new.user_id is distinct from old.user_id
     and coalesce(auth.role(), '') in ('anon', 'authenticated') then
    raise exception 'project owner cannot be changed'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists projects_prevent_owner_change on public.projects;
create trigger projects_prevent_owner_change
  before update on public.projects
  for each row execute function public.prevent_project_owner_change();

-- R4. Admin password check only for signed-in admins, for their own email. -----
-- (It was an unthrottled password-guessing oracle for any email.)
create or replace function public.verify_admin_password(user_email text, plain_password text)
returns boolean
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  stored_hash text;
begin
  if auth.uid() is null
     or not public.is_admin()
     or lower(user_email) <> lower(coalesce(auth.jwt() ->> 'email', '')) then
    return false;
  end if;

  select password_hash into stored_hash from public.admin_credentials where admin_email = user_email;
  if stored_hash is null then
    return false;
  end if;
  return crypt(plain_password, stored_hash) = stored_hash;
end;
$$;

revoke execute on function public.verify_admin_password(text, text) from public, anon;
grant execute on function public.verify_admin_password(text, text) to authenticated;

-- R5. project-assets uploads only into folders the user may write. -------------
-- Allowed object paths (what the app uses):
--   <project_id>/...                                   owner or collaborator of that project
--   banners|thumbnails|moodboard|cluster_covers/<uid>/...  the user's own folder
create or replace function public.can_upload_project_asset(object_name text)
returns boolean
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  parts text[] := storage.foldername(object_name);
  pid uuid;
begin
  if auth.uid() is null or coalesce(array_length(parts, 1), 0) = 0 then
    return false;
  end if;

  if parts[1] in ('banners', 'thumbnails', 'moodboard', 'cluster_covers') then
    return parts[2] = auth.uid()::text;
  end if;

  begin
    pid := parts[1]::uuid;
  exception when others then
    return false;
  end;

  return public.is_project_owner(pid) or public.is_project_member(pid);
end;
$$;

grant execute on function public.can_upload_project_asset(text) to authenticated;

-- The old "update/delete their own assets" policy was FOR ALL, which also
-- covered INSERT (owner = uploader, so any upload passed). Split it.
drop policy if exists "Users can update/delete their own assets" on storage.objects;
drop policy if exists "Users can update their own assets" on storage.objects;
drop policy if exists "Users can delete their own assets" on storage.objects;
create policy "Users can update their own assets" on storage.objects
  for update to authenticated
  using (bucket_id = 'project-assets' and auth.uid() = owner)
  with check (bucket_id = 'project-assets' and auth.uid() = owner);
create policy "Users can delete their own assets" on storage.objects
  for delete to authenticated
  using (bucket_id = 'project-assets' and auth.uid() = owner);

drop policy if exists "Authenticated users can upload assets" on storage.objects;
drop policy if exists "Users can upload to their project folders" on storage.objects;
create policy "Users can upload to their project folders" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'project-assets' and public.can_upload_project_asset(name));

-- profile-photos: files are named "<uid>-<timestamp>.<ext>" by the app; only
-- allow uploading files named with your own user id.
drop policy if exists "Authenticated users can upload profile photos" on storage.objects;
drop policy if exists "Users can upload their own profile photos" on storage.objects;
create policy "Users can upload their own profile photos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'profile-photos' and name like auth.uid()::text || '-%');

notify pgrst, 'reload schema';

-- ===========================================================================
-- 2. 20261202000000_admin_mfa.sql
-- ===========================================================================
-- =============================================================================
-- Admin access via MFA (passkey / authenticator app) — replaces the admin password.
--
-- Admin = profiles.is_admin AND the current session was verified with a second
-- factor (JWT claim aal = 'aal2'). Every admin-only RLS policy goes through
-- public.is_admin(), so the server enforces this, not just the /admin page.
--
-- The old shared admin password (public.admin_credentials +
-- verify_admin_password) is removed: it had leaked in git history, so this
-- makes the leaked value worthless.
-- =============================================================================

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false)
     and coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2';
$$;

-- Account flag only (ignores MFA). The /admin page uses it to decide whether to
-- offer the passkey step or show a 404. It grants no access by itself.
create or replace function public.is_admin_account()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select p.is_admin from public.profiles p where p.id = auth.uid()), false);
$$;

revoke execute on function public.is_admin() from public;
revoke execute on function public.is_admin_account() from public;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.is_admin_account() to authenticated;

drop function if exists public.verify_admin_password(text, text);
drop table if exists public.admin_credentials;

notify pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- 3. Complete rule set (rules not already created by the migrations above)
-- ---------------------------------------------------------------------------
alter table public.projects enable row level security;
alter table public.project_members enable row level security;
alter table public.project_assets enable row level security;

drop policy if exists "Users can create own projects" on public.projects;
create policy "Users can create own projects" on public.projects
  for insert with check (auth.uid() = user_id);

drop policy if exists "Only owners can delete projects" on public.projects;
create policy "Only owners can delete projects" on public.projects
  for delete using (auth.uid() = user_id);

drop policy if exists "Enable read access for all users" on public.website_pages;
create policy "Enable read access for all users" on public.website_pages for select using (true);
drop policy if exists "Enable read access for all users" on public.website_sections;
create policy "Enable read access for all users" on public.website_sections for select using (true);

-- storage: public reads for both buckets
drop policy if exists "Public Access" on storage.objects;
create policy "Public Access" on storage.objects
  for select using (bucket_id = 'project-assets');

drop policy if exists "Anyone can view profile photos" on storage.objects;
create policy "Anyone can view profile photos" on storage.objects
  for select using (bucket_id = 'profile-photos');

-- storage: profile photos editable only by whoever uploaded them
drop policy if exists "Users can update profile photos" on storage.objects;
create policy "Users can update profile photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'profile-photos' and auth.uid() = owner)
  with check (bucket_id = 'profile-photos' and auth.uid() = owner);

drop policy if exists "Users can delete profile photos" on storage.objects;
create policy "Users can delete profile photos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'profile-photos' and auth.uid() = owner);

commit;

-- ---------------------------------------------------------------------------
-- 4. Report (read-only)
-- ---------------------------------------------------------------------------
select 'rules on ' || tablename as item, count(*)::text as value
  from pg_policies
 where schemaname = 'public'
   and tablename in ('projects', 'project_members', 'project_assets', 'website_pages', 'website_sections')
 group by tablename
union all
select 'storage rules for this app', count(*)::text
  from pg_policies
 where schemaname = 'storage' and tablename = 'objects'
   and (coalesce(qual, '') || coalesce(with_check, '')) ~ '(project-assets|profile-photos)'
union all
select 'old admin password table removed', (to_regclass('public.admin_credentials') is null)::text
union all
select 'admin column on profiles', exists(select 1 from information_schema.columns where table_schema='public' and table_name='profiles' and column_name='is_admin')::text
union all
select 'passkey admin check installed', exists(select 1 from pg_proc where proname = 'is_admin_account')::text
union all
select 'admins (set yours next)', (select count(*) from public.profiles where is_admin)::text
order by 1;
