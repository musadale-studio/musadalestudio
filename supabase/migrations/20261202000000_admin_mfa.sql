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
