-- =============================================================================
-- Pin search_path on every function in the public schema that doesn't have one
-- (Supabase security advisor: "Function Search Path Mutable").
--
-- On live this was still missing on two older SECURITY DEFINER functions:
-- handle_new_user and search_users_by_muse_name. A SECURITY DEFINER function
-- without a fixed search_path can be tricked into running objects from another
-- schema, so this matters most for those two.
--
-- Idempotent: functions that already set search_path are left alone.
-- =============================================================================

do $$
declare
  f record;
begin
  for f in
    select p.oid::regprocedure as signature
      from pg_proc p
     where p.pronamespace = 'public'::regnamespace
       and p.prokind = 'f'
       and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')
  loop
    execute format('alter function %s set search_path = public', f.signature);
  end loop;
end;
$$;
