// Builds supabase/live/apply-to-live.sql = pre-clean + the 4 new migrations + full policy set, in one transaction.
const fs = require("fs");
const path = require("path");
const mig = (f) => fs.readFileSync(path.join("supabase/migrations", f), "utf8").replace(/\r\n/g, "\n").trim();

const files = [
  "20261129000000_schema_gaps.sql",
  "20261130000000_security_hardening.sql",
  "20261201000000_review_fixes.sql",
  "20261202000000_admin_mfa.sql",
];

const header = `-- =============================================================================
-- mesh.muses — APPLY TO LIVE (one-time). Generated ${new Date().toISOString().slice(0, 10)} from supabase/migrations.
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
`;

const preclean = `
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
`;

const rebuild = `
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
`;

const body = files
  .map((f) => `\n-- ===========================================================================\n-- 2. ${f}\n-- ===========================================================================\n${mig(f)}\n`)
  .join("");

const out = header + preclean + body + rebuild;
fs.mkdirSync("supabase/live", { recursive: true });
fs.writeFileSync("supabase/live/apply-to-live.sql", out);
console.log("written", out.split("\n").length, "lines");
