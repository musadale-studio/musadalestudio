# repo-clean — audit findings & running issue log

Reference file for Claude (and humans). It records what the codebase audit found,
what was done about each item, and any NEW issue found later. Append to the
"Running log" section at the bottom whenever something new comes up.

Status legend: [FIXED] done in code · [SQL-PENDING] migration written, must be
applied to the live Supabase DB · [OPEN] still to do · [DEFERRED] intentionally
left for later, with reason.

Audit date: 2026-11-30 (branch `repo-clean`).

---

## Critical

- C1 [SQL-PENDING] CMS tables (`website_pages`, `website_sections`) had
  INSERT/UPDATE/DELETE policies `USING (true)` (old `fix_cms_permissions.sql`),
  so anyone with the public anon key could rewrite site content. The admin
  password screen only flipped a React state flag — no server-side protection.
  -> `supabase/migrations/20261130000000_security_hardening.sql` restricts writes
  to `public.is_admin()`.
- C2 [SQL-PENDING] `projects` had a permissive `"Users can view all projects"
  USING (true)` SELECT policy (old COMPLETE_PROFILE_SETUP.sql). Policies are
  OR-ed, so it overrode the stricter public/owner policy and exposed private
  (planning) projects. -> dropped in the same hardening migration.
- C3 [FIXED, partial] `src/integrations/supabase/types.ts` was corrupt (UTF-16
  npx output). Replaced with a hand-written `Database` type matching the columns
  the app uses. Regenerate from the live DB when possible:
  `npx supabase gen types typescript --project-id kjpgcagmnjvsoqxzzdhv > src/integrations/supabase/types.ts`
  (needs `npx supabase login`).
- C4 [FIXED] Banner, thumbnail and moodboard images were stored as base64 data
  URLs inside the `projects` row and mirrored to localStorage on every keystroke
  (quota overflow -> crash risk). Now uploaded to the `project-assets` storage
  bucket via `src/lib/storage.ts`; only URLs are saved. Old base64 rows still
  render (img accepts data URLs). The preview write to localStorage is wrapped
  in try/catch.

## High

- H1 [FIXED] Two theme systems: next-themes on <html> AND a
  `<div className={theme}>` wrapper from AppContext (always "dark", so every
  `dark:` variant was always on; Settings light/dark only re-themed that div,
  not dialogs/portals). Now next-themes only; Settings uses `useTheme()`;
  ThemeToggle uses `resolvedTheme` so "system" works.
- H2 [FIXED] Projects with status `out_for_call` matched neither Workshelf tab
  and disappeared. Status->tab mapping is centralised in
  `src/lib/projects.ts#getWorkshelfTab` (out_for_call -> "my-projects").
- H3 [FIXED] Grid views used `select('*')` (pulled notes/moodboard/images for
  every card). Now select `PROJECT_CARD_COLUMNS` only.
- H4 [FIXED] Project update payload included `user_id`, which would transfer
  ownership to a collaborator on save. `user_id` is now sent on insert only.
- H5 [FIXED] "Private/Public" badge computed 3 different ways. Single rule now:
  `isProjectPublic(status)` (matches the RLS policy: out_for_call/completed are
  public). Clusters still store `is_private` in the DB (unchanged).
- H6 [FIXED + SQL-PENDING] Admin email hard-coded in client bundle. Admin access
  now = `profiles.is_admin = true` (column added by hardening migration) +
  existing `verify_admin_password` RPC. Until the migration is applied and
  your profile row has `is_admin = true`, /admin will deny access.
- H7 [FIXED, structure] migrations folder mixed timestamped migrations with
  ad-hoc fix/diagnostic scripts, plus more SQL in repo root. All legacy scripts
  moved to `supabase/legacy-sql/` (kept for history, NOT to be re-run). Going
  forward: only timestamped files in `supabase/migrations/`. Recommended next
  step: `npx supabase db pull` to capture the real live schema as a baseline.

## Medium

- M1 [FIXED] Deleted stray repair scripts in `src/components/modals/`
  (fix*.js/.mjs/.py/.ps1) and root `diff.txt`.
- M2 [FIXED] Removed unused shadcn toast system (toast.tsx, toaster.tsx,
  use-toast x2). Sonner is the single toast system.
- M3 [FIXED] Dead AppContext state removed (sidebarCollapsed,
  isFeatureGateModalOpen, workshelfItems/addWorkshelfItem, theme/setTheme).
  Context value memoised. Added `projectsVersion` / `refreshProjects()` so
  lists refetch without full page reloads.
- M4 [FIXED] Duplicates merged: crop modals -> `ImageCropModal`; ExploreSearch/
  UserSearch share `useUserSearch` hook; duplicate-title check ->
  `findDuplicateProjectTitle`; upload flows -> `uploadToBucket` (clusters,
  assets, banner/thumbnail, moodboard). EditProfileModal still has its own
  profile-photos upload (kept as-is to avoid changing that bucket's paths).
- M5 [FIXED] Command palette linked to non-existent /clusters and /search.
- M6 [FIXED] `useCMS` never removed its realtime channel (cleanup was returned
  from inside an async fn).
- M7 [FIXED] Mobile nav let signed-out users open Gallery/Calls while desktop
  showed the login modal. Both navs now use the same rule (login required).
- M8 [FIXED 2026-11-30] Hard-coded dark colours (`bg-[#0a0a0a]`, `text-white`,
  `bg-white text-black`, `white/xx`) converted to theme tokens (`bg-background`,
  `text-foreground`, `bg-foreground text-background`, `foreground/xx`) in the
  project editor, cards, modals, search, public view and pages. White kept on
  purpose: text over images / dark overlays, red/green action buttons, the
  black logo block in TopNav. RichTextEditor white/grey swatches now render as
  foreground/muted in both themes.
- M9 [FIXED via C4] Dirty-check stringified multi-MB base64 state each render;
  state is now small URLs.
- M10 [FIXED] CreateClusterModal did `window.location.href = ...` (full reload)
  after save; now calls `refreshProjects()`. Cluster save is still several
  sequential requests (no transaction) — see OPEN-1.

## Low

- L1 [FIXED] Deleted 29 unused shadcn ui components (+ popover, only used by
  the dead SearchBar). Re-add any with `npx shadcn@latest add <name>`.
- L2 [FIXED] Removed unused deps (react-day-picker, embla, recharts, input-otp,
  react-resizable-panels, vaul, react-hook-form, @hookform/resolvers, zod,
  date-fns, pg, lovable-tagger, @tanstack/react-query, unused @radix-ui/*).
- L3 [FIXED] Deleted SearchBar, CookieConsent (returned null), use-mobile,
  LoadingSkeleton, unused ContentGrid.
- L4 [FIXED] Unused `onSave` props/imports removed; LoginModal double reset.
- L5 [FIXED] Removed `bun.lockb`; npm + package-lock.json is the package manager.
- L6 [FIXED] Lovable leftovers: README rewritten, index.html meta, package
  name, root duplicate `mm_typo.png`, `public/placeholder.svg`.
- L7 [OPEN] Settings switches (visibility, notifications, analytics, Upgrade)
  are not wired to anything. Labelled "coming soon" for now.
- L8 [FIXED, partial] Added `npm run typecheck`; ESLint warns on unused vars;
  Supabase URL/key read from `VITE_SUPABASE_*` env vars (falls back to the
  current public values so deploys keep working). Real unit tests added for
  `src/lib/projects.ts`. `strict: true` NOT enabled yet (see OPEN-2).
- L9 [FIXED] Shared constants (statuses, mediums) in `src/lib/projects.ts`.

---

## Open follow-ups

- OPEN-1 Cluster create/edit should be one Postgres function (rpc) so a failure
  can't leave projects half-grouped.
- OPEN-2 Turn on TypeScript `strict` once types.ts is regenerated from the live DB.
- OPEN-3 Apply `20261130000000_security_hardening.sql` in Supabase SQL editor,
  then `update profiles set is_admin = true where email = '<admin email>';`.
- OPEN-4 `project_assets.thumbnail_url`, `projects.thumbnail/banner_url/
  is_cluster/parent_id/deleted_at/is_private` are used by the app but no
  migration in the repo creates them -> schema history is incomplete. Fix with
  `supabase db pull` baseline.
- OPEN-5 [DONE] M8 light-theme pass (see M8).
- OPEN-6 Old base64 images already in DB rows remain until each project is
  re-saved with a new image; a one-off migration script could move them.

---

- OPEN-7 [SECURITY] The admin password was committed in plain text (old
  ADMIN_*.md docs + admin_auth_setup*.sql, now redacted in docs/legacy and
  supabase/legacy-sql) and stored as an UNSALTED sha256. It is still in git
  history -> CHANGE THE ADMIN PASSWORD, and store it with bcrypt
  (`crypt(pw, gen_salt('bf'))`). `verify_admin_password(email, pw)` is callable
  by anyone, so it is a brute-force oracle; consider limiting it to
  `is_admin()` callers.
- OPEN-8 14 ESLint warnings remain (0 errors): react-hooks/exhaustive-deps on
  fetch-in-useEffect functions (Calls, Profile, ProjectEditor,
  PublicProjectView, ProfileContext, ClusterView) and react-refresh notes on
  context/ui files. Fix by moving fetches into hooks with useCallback, or adopt
  a data library (e.g. TanStack Query) when the data layer grows.
- OPEN-9 `RichTextEditor` uses `prose` classes but @tailwindcss/typography was
  never registered in tailwind.config (so they did nothing). Plugin dependency
  removed; current look unchanged. Add the plugin deliberately if wanted.
- OPEN-10 Bundle is ~970 kB (one chunk). Add route-level `React.lazy` code
  splitting when convenient.
- OPEN-11 [DONE 2026-11-30] Signed-in flows (save project, upload banner/thumbnail/moodboard,
  clusters, restore/delete) could not be clicked through during cleanup (no
  test login). Smoke-test them after pulling this branch.

---

## Running log (append new issues here)

- 2026-11-30: Audit + cleanup pass on branch `repo-clean`.
  Verified: `npm run typecheck` OK, `npm test` 9/9 pass, `npm run build` OK,
  `npm run lint` 0 errors / 14 warnings. Browser smoke test (signed out): home,
  about, gallery render with no console errors; theme toggle switches to light
  correctly; signed-out Discover opens login modal; /admin redirects home.
- 2026-11-30: Correction to audit L4 — `Users`/`Box` icons in ProjectBrainstorm
  ARE used; only `onSave` props were dead.
- 2026-11-30: Decision — public projects = ongoing / out_for_call / completed
  (planning is private). This matches what the UI already showed visitors;
  the older RLS migration only allowed out_for_call/completed. Encoded in
  `isProjectPublic` + the hardening migration.
- 2026-11-30: `src/pages/NewProject.tsx` renamed to `ProjectEditor.tsx`
  (route `/project/:id/:tab?` unchanged). `/newproject` still redirects.
- 2026-11-30: New image uploads go to `project-assets` under
  `banners/<uid>/`, `thumbnails/<uid>/`, `moodboard/<uid>/`, `cluster_covers/<uid>/`.
- 2026-11-30: M8 light theme fixed; verified /project/new Overview, Brainstorm
  and Crew tabs in light and dark in the browser (no console errors).
- 2026-11-30: Decision — live accounts are NOT wiped (user chose to keep them).
- 2026-11-30: Testing now uses a LOCAL Supabase stack + seeded dummy accounts
  (see CLAUDE-REF/test-accounts.md). Added: baseline schema migration
  `20260301000000_baseline_schema.sql` (reconstructs tables/functions the live
  DB got from ad-hoc scripts), `20261129000000_schema_gaps.sql`
  (project_assets.thumbnail_url), `supabase/seed.sql`, `supabase/config.toml`,
  `scripts/local-env.mjs`, npm scripts db:start / db:reset / db:stop /
  dev:local, and the supabase CLI devDependency. Needs Docker Desktop.
  NOT yet run (no Docker on this machine) — the first run may surface SQL
  fixes; log them here.
- 2026-11-30: NEW ISSUE (fixed in the hardening migration) — RLS recursion:
  the projects SELECT/UPDATE policies queried project_members, whose own
  policy queried project_members and projects, which Postgres can reject with
  "infinite recursion detected in policy". Replaced with SECURITY DEFINER
  helpers is_project_owner / is_project_member / is_project_public.
  [SQL-PENDING on live]
- 2026-11-30: The baseline limits profile-photos storage update/delete to the
  uploader (owner). The legacy policy let any signed-in user delete any
  photo; live keeps the legacy policy until migrated.
- 2026-11-30: LOCAL STACK RUNNING (Docker Desktop 4.101, per-user install at
  %LOCALAPPDATA%\Programs\DockerDesktop). All 7 migrations + seed apply
  cleanly on a fresh DB (`supabase start` and `supabase db reset`).
- 2026-11-30: FULL SMOKE TEST PASSED with dummy accounts (local only):
  sign in/out; profile view + edit + photo upload; create project with
  thumbnail + banner crop/upload (stored as storage URLs, not base64);
  status -> correct Workshelf tab + Public/Private badge; brainstorm notes,
  checklist, moodboard upload, crew/resource requirements persist; assets
  media upload, link add, delete (storage file removed too); duplicate
  title rejected (case-insensitive); cluster create (no page reload), open,
  move project out; delete -> recycle bin -> restore with rename (conflict
  path) -> permanent delete; visitor profile, calls tab, public project page,
  follow/unfollow, muse search; private draft hidden from other muses and
  anonymous (REST + both URLs); /admin: wrong password rejected, right one
  enters; non-admin -> /404; light + dark on signed-in pages.
- 2026-11-30: NEW ISSUE FOUND + FIXED — privilege escalation: the first
  version of prevent_self_admin_escalation was SECURITY DEFINER, so its
  current_user check always saw the owner and any user could PATCH their own
  profile to is_admin = true (confirmed: visitor became admin, then wrote CMS
  rows). Now SECURITY INVOKER + checks auth.role() in (anon, authenticated),
  also on INSERT. Re-tested: escalation -> 403, CMS write -> 403, normal
  profile edit -> 200. (Never applied to live, so live was not exposed by it.)
- 2026-11-30: NEW ISSUE FOUND + FIXED — stuck sign-out: when the server
  session is already revoked/expired, supabase-js signOut() (even
  scope "local") returned "Auth session missing" and kept the stored
  session, so the user stayed signed in. New `src/lib/auth.ts#signOut`
  falls back to removing the stored session and reloading. Re-tested.
- 2026-11-30: NEW ISSUE FOUND + FIXED — top-nav avatar didn't update after
  editing the profile photo until a reload (ProfileContext not refreshed).
  Profile page now calls refreshProfile() after save. Re-tested.
- 2026-11-30: NEW ISSUE FOUND + FIXED — "Moved to cluster successfully" toast
  shown when moving a project OUT of a cluster. Now "Moved out of the cluster".
- 2026-11-30: Known, not fixed (minor): after saving, the
  `#project-<id>` scroll anchor is dropped because Workshelf rewrites the
  URL search params on mount; the saved project isn't auto-scrolled to.
- 2026-11-30: REVIEW of the staged repo-clean work. Open findings:
  - R1 [HIGH, FIXED 2026-11-30, confirmed locally] A collaborator (project_members row)
    can PATCH `projects.user_id` via the API and take over the project
    (then delete it). The UPDATE policy allows owner OR member, and nothing
    locks `user_id`. Not reachable from the UI yet (no "add collaborator"
    feature), but it must be fixed before collaboration ships. Fix: an
    INVOKER trigger rejecting `user_id` changes from anon/authenticated
    (same pattern as `prevent_self_admin_escalation`).
  - R2 [MEDIUM, FIXED] PublicProjectView overlays `localStorage.preview_<id>`
    on the DB data, so unsaved or discarded editor changes show in the
    owner's browser as if published. preview_* keys are never cleaned up.
    Fix: clear on save/leave, and only apply when the viewer is the owner
    with unsaved changes.
  - R3 [MEDIUM, FIXED (see note on cron)] Storage orphans: replacing a banner/thumbnail/
    moodboard image, removing a moodboard image, and the 30-day recycle-bin
    cron (rows only) leave files in storage forever.
  - R4 [MEDIUM, FIXED] `verify_admin_password(email, pw)` can be called by any
    signed-in user for any email: an unthrottled password-guessing oracle.
    Restrict to `is_admin()` callers / auth.email() (relates to OPEN-7).
  - R5 [LOW, FIXED] The project-assets storage INSERT policy lets any signed-in
    user upload into any path (e.g. another project's folder). They can't
    overwrite or delete others' files (owner-only).
  - R6 [LOW, FIXED] Duplicate-title check: in PostgREST `ilike`, `*` also acts
    as a wildcard. useCMS doesn't clear sections when the slug changes. Seed
    passwords are committed (local-only, never reuse them on live).
- 2026-11-30: Added CLAUDE-REF/claude.md (Claude's README / session context)
  and a root CLAUDE.md pointing to it.
- 2026-11-30: When applying to LIVE: mark the baseline as applied
  (`npx supabase migration repair --status applied 20260301000000`), then
  run schema_gaps + security_hardening.
- 2026-11-30: REVIEW FIXES R1–R6 implemented and verified.
  - R1: migration `20261201000000_review_fixes.sql` adds INVOKER trigger
    `prevent_project_owner_change`: user_id can't change via the API.
  - R2: `src/lib/preview.ts` — the preview is owner-only, the editor clears it
    on close/pagehide, and leftovers expire after 6h. Verified: "Leave without
    saving" and route changes clear it; the public page shows the saved title.
  - R3: on save, the editor deletes replaced/removed banner, thumbnail and
    moodboard files (`removedUrls`). Permanent delete removes the row first,
    then all its files (images + `<projectId>/` asset folder). Cluster delete
    removes the cover. Workshelf purges the user's >30-day recycle-bin items
    (rows + files) once per visit. Verified each via storage.objects. Note:
    the DB cron still deletes rows only, for users who never return. A
    scheduled Edge Function would close that gap (future).
  - R4: `verify_admin_password` returns false unless the caller is a
    signed-in admin checking their own email; EXECUTE revoked from anon.
  - R5: project-assets INSERT is limited by `can_upload_project_asset(name)`
    (own banners/thumbnails/moodboard/cluster_covers folder, or a project you
    own or collaborate on). NEW FINDING while fixing: the old policy "Users can
    update/delete their own assets" was FOR ALL, which also allowed any
    INSERT; it is now split into UPDATE + DELETE. profile-photos INSERT is
    now limited to files named `<uid>-…`.
  - R6: duplicate-title check compares in JS (`sameTitle`), so no wildcard
    surprises ("Regression*" no longer collides; "  regression film " still
    rejected). useCMS clears sections when the slug changes. Seed passwords:
    accepted (local only).
- 2026-11-30: NEW FIX — `/workshelf?tab=recycle-bin` deep link opened "Work in
  progress"; `tabFromParam` now handles all tabs + legacy aliases.
- 2026-11-30: NEW TOOLING — `npm run test:security` (scripts/security-check.mjs):
  28 attack/permission checks against the LOCAL stack as the dummy users,
  self-cleaning, refuses to run against a non-local URL. It failed 7 checks
  before the review fixes and passes all 28 after. Run it after any SQL/RLS
  change. Unit tests: 18 (added preview + image-diff + title tests).
- 2026-11-30: Regression pass after fixes (local, dummy accounts): create
  project + thumbnail/banner, replace banner, moodboard add/remove, assets
  upload, unsaved-changes dialog, duplicate titles, delete -> recycle ->
  permanent delete, expired purge, cluster with cover create/delete, restore
  with conflict, admin login, visitor: /admin blocked, private projects
  hidden, sign out, light theme. All passed. Realtime websocket errors in
  the console came only from containers restarting during `db reset`.
- 2026-12-01: VALIDATION RUN (new session, nothing changed since staging).
  Docker Desktop had to be started (not auto-started after reboot). Fresh
  `db reset`: all 8 migrations + seed apply cleanly. `test:security` 28/28.
  The script was mutation-tested: dropping the owner-change and self-admin
  triggers made 5 checks FAIL, and restoring them -> 28/28 again, so the
  checks really detect regressions. typecheck OK, unit tests 18/18, build
  OK, lint 0 errors / 14 warnings. A static claim-checker over this log
  verified 41/42 items; the 1 "fail" (M4) was a checker false positive
  (`types.ts` declares the RPC type; the only real caller is useMuseSearch).
  Browser spot-check: M7 (signed-out Discover -> login), H1 (light theme, no
  dark wrapper), H2/H5 (out_for_call -> My Projects + PUBLIC), X2 (sign-out),
  no console errors. Local DB reset back to the clean seed afterwards.
- 2026-12-01: ADMIN AUTH REPLACED (user request: "a passkey only I can know").
  - Old: shared admin password (bcrypt/sha256 in public.admin_credentials,
    checked by verify_admin_password). It had leaked in git history (2 old
    commits on every branch on GitHub). Migration
    `20261202000000_admin_mfa.sql` DROPS the table + function, so the leaked
    value is now worthless; no history rewrite needed for security.
  - New: admin = profiles.is_admin AND MFA-verified session (aal2), enforced in
    public.is_admin() (all admin RLS goes through it). is_admin_account() =
    flag only, for UI routing. Factors: passkey (WebAuthn) and authenticator app
    (TOTP) via Supabase Auth MFA. UI: src/lib/adminMfa.ts,
    src/components/admin/{AdminUnlock,AdminSecurity,TotpEnrollment}.tsx.
    First visit -> enroll; later -> unlock; Settings -> Security add/remove
    (can't remove the last factor).
  - Local config: [auth.mfa.totp], [auth.mfa.web_authn] and [auth.webauthn]
    rp_id/rp_origins in supabase/config.toml. FOUND: without [auth.webauthn]
    the auth server returns 500 "must provide at least one value to the
    'RPOrigins' field" on passkey challenges (request params are ignored).
  - FOUND + FIXED: factor friendly names must be unique per user (adding a 2nd
    "Authenticator app" failed with mfa_factor_name_conflict). nextFactorName()
    auto-numbers ("Authenticator app 2"); unit-tested.
  - test:security now 32 checks: admin without MFA is NOT admin and can't write
    CMS; admin with MFA can; non-admin with MFA still isn't; wrong code rejected;
    old password function/table gone (404). Script enrolls throwaway TOTP
    factors via the API (RFC 6238 in Node) and removes them.
  - Browser-verified (local, dummy accounts): enrollment screen, TOTP setup with
    QR + secret -> aal2 -> dashboard; Security tab add backup + remove; sign out
    and in -> "Unlock admin" -> wrong code rejected -> right code unlocks;
    visitor -> /404; fresh tab with no console errors. Passkey: server issues
    valid creation options (rp localhost / "mesh.muses", ES256/RS256…); the
    final device prompt (Windows Hello / Touch ID) needs the user.
  - Email in git history: personal info, not a credential. Left as is (a
    history rewrite + force-push of all branches would be needed; user can ask).
  - Added CLAUDE-REF/live-rollout.md: plain-language migration table + live
    steps (backup, read-only check query, enable MFA, apply 4 migrations in
    order, deploy code together, set is_admin, enroll passkey, recovery SQL).
- 2026-12-06: Pushed repo-clean (f2d833b) to GitHub; main/live untouched. Supabase
  connector only sees the user's portfolio projects, not kjpgcagmnjvsoqxzzdhv.
- 2026-12-06: Built `supabase/live/apply-to-live.sql` (npm run build:live-sql) for the
  user to paste in the SQL Editor: pre-drops ALL old rules on projects /
  project_members / project_assets / website_* and the two app storage buckets (live
  rule names are unknown), applies the 4 migrations, recreates insert/delete/read
  rules, one transaction, ends with a report. Verified on a live-like local DB
  (only old migrations + legacy "anyone" rules from fix_cms_permissions.sql + a
  permissive select/update on projects): run twice -> identical report; projects
  ends with exactly 4 rules; then seed + test:security 32/32.
- 2026-12-06: LIVE RUN #1 of apply-to-live.sql FAILED (nothing changed, it is one
  transaction): `42P13 cannot change name of input parameter "pid"`. Live already
  has `is_project_member(pid uuid)`, which isn't in any repo SQL, so live was hand-edited
  beyond legacy-sql. Fix: step 1b drops old versions of the helper functions
  the file re-creates (is_project_owner/member/public, can_upload_project_asset,
  verify_admin_password; non-boolean is_admin/is_admin_account), without CASCADE,
  after old rules are dropped. Retested on a live-like DB that also had
  is_project_member(pid)/is_project_owner(pid) used by rules plus a renamed
  verify_admin_password: runs twice OK, security 32/32. Lesson: live has unknown
  objects; prefer the read-only inspection (or connector access) before live SQL.
- 2026-12-07: LIVE INSPECTED (read-only, dashboard SQL Editor in the browser pane;
  the claude.ai Supabase connector reaches a different account). Findings:
  - All 4 migrations ARE applied on live (the user's re-run of the fixed file worked):
    new rules on projects / project_members / project_assets / website_* / storage,
    is_admin() requires aal2, is_admin_account() exists, admin_credentials and
    verify_admin_password are gone, guard triggers installed. No migrations table
    (everything was run by hand in the SQL editor). 0 MFA factors, no admin yet.
  - NEW: 4 hand-made tables NOT in the repo or code (calls, gallery, my_workshelf,
    saved), empty, each with "Allow all operations" USING(true)/CHECK(true), so anyone
    with the anon key could read/write them. Fix: migration
    20261207000000_live_cleanup.sql drops those rules (RLS stays on, tables kept) and
    pins search_path on older functions (advisor "Function Search Path Mutable").
  - Security Advisor: 0 errors, 45 warnings (the list is virtualized; the visible
    ones were search_path warnings).
  - Live MFA settings: TOTP enabled; no WebAuthn/passkey option shown for this
    project, so live admin unlock = authenticator app. AdminUnlock/AdminSecurity now
    show a plain message if passkeys are off server-side (describeMfaError, tested).
  - Writing to live from Claude is blocked by the permission classifier: the cleanup
    plus the admin flag for the owner's account were put in the live SQL Editor for
    the USER to review and Run. Never write personal emails into repo files.
- 2026-12-07: User ran the final cleanup in the live SQL Editor. Verified read-only:
  0 rules on calls/gallery/my_workshelf/saved, 1 admin (owner), admin_credentials
  absent, is_admin requires aal2. Still without search_path on live:
  handle_new_user, search_users_by_muse_name (older live versions; SECURITY DEFINER),
  to pin next. repo-clean fast-forwarded into main and pushed (86f57e4) = deploy.
- 2026-12-07: FINAL CODE-CLEANUP PASS (branch repo-clean).
  - Lint: 14 warnings -> 0. New hook src/hooks/useLatestCallback.ts (stable function
    that calls the latest version) for "load data" functions used in effects
    (Profile, Calls, PublicProjectView, ProfileContext, ProjectEditor baseline).
    ProjectEditor reads projectId via a ref in the fetch effect. Real missing deps
    added in CreateClusterModal (editingCluster, setEditingCluster) and ProjectCard
    (project.parent_id). eslint react-refresh allowExportNames for useApp,
    useProfile, buttonVariants, toast. OPEN-8 DONE.
  - Bundle: pages lazy-loaded (React.lazy + Suspense, PageLoading spinner; Home and
    NotFound eager) + vendor chunks (react, supabase, motion). App chunk 981 kB ->
    268 kB, no >500 kB warning; ProjectEditor is its own 93 kB chunk. OPEN-10 DONE.
  - Workshelf now scrolls to the saved project: the #project-<id> hash is captured
    on first render (the ?tab= sync was dropping it). Verified with 15+ projects.
  - NEW + FIXED: /public/project/<invalid id> showed a blank page (uuid parse error
    went to catch). Now redirects to /404.
  - Migration 20261208000000_pin_function_search_path.sql: pins search_path on every
    public function lacking one (live: handle_new_user, search_users_by_muse_name,
    both SECURITY DEFINER). Applied locally; NOT yet on live (user Run needed).
  - Verified: typecheck OK, lint 0/0, unit 23/23, build OK, test:security 32/32,
    browser tour of every page (lazy chunks load), save -> scroll, admin page,
    sign-out (local dummy accounts).
- 2026-12-07: Cleanup pass published: main fast-forwarded to repo-clean (8f69989).
