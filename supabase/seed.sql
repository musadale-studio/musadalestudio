-- =============================================================================
-- LOCAL DEVELOPMENT SEED — runs only against the local Supabase stack
-- (`npm run db:start` / `npm run db:reset`). Never run this on the live project.
--
-- Test accounts (credentials also listed in CLAUDE-REF/test-accounts.md):
--   muse.tester@musadale.test   main test muse + admin (is_admin = true; unlocks /admin with MFA)
--   muse.visitor@musadale.test  second muse, for visitor / follow / public-view checks
-- =============================================================================

do $$
declare
  tester_id  uuid := '11111111-1111-4111-8111-111111111111';
  visitor_id uuid := '22222222-2222-4222-8222-222222222222';
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values
    ('00000000-0000-0000-0000-000000000000', tester_id, 'authenticated', 'authenticated',
     'muse.tester@musadale.test', extensions.crypt('1IkgP6O38FUHu3!7', extensions.gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}', '{"muse_name":"Tester Muse"}', now(), now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', visitor_id, 'authenticated', 'authenticated',
     'muse.visitor@musadale.test', extensions.crypt('TqDiukjuUoFmFN!7', extensions.gen_salt('bf')), now(),
     '{"provider":"email","providers":["email"]}', '{"muse_name":"Visitor Muse"}', now(), now(), '', '', '', '')
  on conflict (id) do nothing;

  insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values
    (tester_id::text, tester_id,
     jsonb_build_object('sub', tester_id::text, 'email', 'muse.tester@musadale.test', 'email_verified', true),
     'email', now(), now(), now()),
    (visitor_id::text, visitor_id,
     jsonb_build_object('sub', visitor_id::text, 'email', 'muse.visitor@musadale.test', 'email_verified', true),
     'email', now(), now(), now())
  on conflict do nothing;

  -- Profiles are created by the on_auth_user_created trigger; make the tester an admin.
  update public.profiles set is_admin = true where id = tester_id;

  -- Admin unlock uses MFA (passkey / authenticator app), enrolled on first visit to /admin.

  -- Sample content so pages aren't empty.
  insert into public.website_pages (slug, name) values ('home', 'Home') on conflict (slug) do nothing;

  insert into public.projects (user_id, title, brief, status)
  values
    (visitor_id, 'Visitor Public Film', 'A public project owned by the visitor muse.', 'ongoing'),
    (visitor_id, 'Visitor Open Call', 'Looking for collaborators.', 'out_for_call'),
    (visitor_id, 'Visitor Private Draft', 'Planning stage — must NOT be visible to other muses.', 'planning');
end;
$$;
