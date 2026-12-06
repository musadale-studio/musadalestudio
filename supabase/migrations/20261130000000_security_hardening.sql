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
