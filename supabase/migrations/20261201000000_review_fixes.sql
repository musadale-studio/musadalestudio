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
