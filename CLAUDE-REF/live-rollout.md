# Live rollout — taking the repo-clean work to the live site

Everything on branch `repo-clean` has been built and tested against a LOCAL copy
of the database. The live Supabase project (`kjpgcagmnjvsoqxzzdhv`) has not been
touched. This is the checklist for bringing it live. Run each step yourself;
nothing here should be run by Claude against live.

## What "migrations" are

A migration is a SQL file that changes the database structure or its security
rules (tables, columns, who-can-see-what policies, functions). They live in
`supabase/migrations/` and run in filename (date) order. Your live database was
originally built by hand from loose scripts, so it doesn't have the new rules yet.

| File | Run on live? | What it does, in plain words |
|---|---|---|
| `20260301000000_baseline_schema.sql` | **No** (live already has this) | Recreates the whole original database from scratch. Exists so a fresh local copy matches live. If you use the Supabase CLI, mark it as already applied (see the end). |
| `20260310…`, `20260313…`, `20260320…`, `20260325…` | Already on live | The four older migrations you had. |
| `20261129000000_schema_gaps.sql` | **Yes, 1st** | Adds the one column the app used but no script created (`project_assets.thumbnail_url`). Harmless if it already exists. |
| `20261130000000_security_hardening.sql` | **Yes, 2nd** | **The big security fix.** Only admins can edit homepage content (before: anyone with the public key could). "Planning" projects become truly private. Users can't make themselves admin. Fixes a policy loop between projects and collaborators. Adds the `is_admin` flag to profiles. |
| `20261201000000_review_fixes.sql` | **Yes, 3rd** | A collaborator can't take over a project's ownership. Uploads only go into folders you're allowed to use, and profile photos must be named for your own account. |
| `20261202000000_admin_mfa.sql` | **Yes, 4th** | **Replaces the admin password with a passkey / authenticator app.** Admin = your account flag **and** a session verified with your second factor; the database enforces it. **Deletes the old `admin_credentials` table and password function**, so the password that leaked in git history no longer works anywhere. |

## Steps

**0. Back up.** Supabase Dashboard → Database → Backups (or Project Settings →
Database → download a backup) so you can roll back.

**1. Read-only check (safe).** Paste this into Dashboard → SQL Editor and run it.
It changes nothing. Send Claude the output so it can confirm the migrations fit
your live database (policy names, columns) before you apply anything.

```sql
select 'policy' as kind, schemaname || '.' || tablename as object, policyname as name, cmd as detail
  from pg_policies
 where (schemaname = 'public' and tablename in ('projects','project_members','project_assets','profiles','follows','website_pages','website_sections'))
    or (schemaname = 'storage' and tablename = 'objects')
union all
select 'column', table_name, column_name, data_type
  from information_schema.columns
 where table_schema = 'public' and table_name in ('projects','project_assets','profiles')
union all
select 'function', 'public', proname, pg_get_function_identity_arguments(oid)
  from pg_proc where pronamespace = 'public'::regnamespace
union all
select 'bucket', 'storage', id, public::text from storage.buckets
union all
select 'extension', 'pg', extname, extversion from pg_extension
union all
select 'trigger', event_object_table, trigger_name, action_timing || ' ' || event_manipulation
  from information_schema.triggers where trigger_schema = 'public'
order by 1, 2, 3;
```

**2. Turn on MFA.** Dashboard → Authentication → Multi-Factor (MFA):
- enable **TOTP (authenticator app)**;
- enable **WebAuthn / passkeys** if your project offers it. Set the relying
  party to your site's domain (ID = the bare domain, e.g. `musadale.studio`;
  origin = `https://musadale.studio`). If passkeys aren't available on your
  plan yet, the authenticator-app option works the same way and passkeys can be
  switched on later with no code change.

**3. Apply the migrations: ONE file.** Paste all of `supabase/live/apply-to-live.sql`
into the SQL Editor and Run. It bundles the 4 migrations in order, first removes
whatever old access rules exist (whatever their names), then recreates the full
correct set, all in one transaction (all-or-nothing), and ends with a short report.
Safe to run twice. Regenerate it after any migration change: `npm run build:live-sql`.
Tested 2026-12-06 on a live-like local DB (old migrations + legacy permissive rules):
all holes removed, idempotent, `test:security` 32/32 afterwards.

**4. Deploy the new site code at the same time** (merge `repo-clean`, let
Vercel deploy). Old code and new database (or the reverse) don't fit together:
the old admin page calls the deleted password function, and some old upload
paths are blocked by the new rules.

**5. Make yourself admin** (SQL Editor, put your sign-in email):
```sql
update public.profiles set is_admin = true where email = '<your sign-in email>';
```

**6. Set up your key.** Sign in on the live site and open `/admin`. You'll be
asked to **create a passkey** (fingerprint / face / PIN on this device) or use
an authenticator app. Then go to **Settings → Security** and add a second method
(e.g. an authenticator app on your phone) as a backup.

**Recovery** (lost every device): in the SQL Editor run
```sql
delete from auth.mfa_factors
 where user_id = (select id from auth.users where email = '<your sign-in email>');
```
then sign in and set up a new key on `/admin`. Only someone with access to your
Supabase dashboard can do this.

**About the leaked password and email in git history:** after step 3 the old
password does nothing (the table and function holding it are gone). Your email
remains visible in two old commits. That's personal info, not a credential, so
rewriting history isn't needed for security. If you want it gone anyway, that's
a separate history rewrite + force-push of every branch (ask Claude).

**Supabase CLI users:** instead of pasting files, link the project and run
`npx supabase migration repair --status applied 20260301000000` once, then
`npx supabase db push`, which applies only the four new files.
