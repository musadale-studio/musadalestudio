-- =============================================================================
-- Live cleanup (2026-12-07) — found while inspecting the live database.
-- Idempotent and safe where these objects don't exist (e.g. a fresh local DB).
--
-- 1. Four tables created by hand on live (calls, gallery, my_workshelf, saved)
--    are not used by the app, are empty, and had "Allow all operations" rules
--    (USING true / WITH CHECK true), i.e. anyone with the public anon key could
--    read and write them. Remove those rules; RLS stays on, so the API can no
--    longer touch them. The tables themselves are kept (nothing is deleted).
-- 2. Pin search_path on older functions flagged by the Supabase security advisor
--    ("Function Search Path Mutable").
-- =============================================================================

do $$
declare
  t text;
begin
  foreach t in array array['calls', 'gallery', 'my_workshelf', 'saved'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop policy if exists %I on public.%I', 'Allow all operations on ' || t, t);
      execute format('alter table public.%I enable row level security', t);
    end if;
  end loop;
end;
$$;

do $$
declare
  f record;
begin
  for f in
    select p.oid::regprocedure as signature
      from pg_proc p
     where p.pronamespace = 'public'::regnamespace
       and p.proname in ('get_projects_count', 'get_follower_count', 'get_following_count', 'is_following',
                         'handle_cms_updated_at', 'handle_updated_at', 'cleanup_old_deleted_projects',
                         'cleanup_expired_recycle_bin')
       and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')
  loop
    execute format('alter function %s set search_path = public', f.signature);
  end loop;
end;
$$;
