# claude.md — Claude's README for Musadale (mesh.muses)

**Read this first in every session.** It is Claude's working memory for this repo:
what the project is, how it's built, how we work, and exactly where we left off.
Keep it current: update "Current state" and "Next up" at the end of every work
session, and add anything a fresh Claude would otherwise have to rediscover.

Last updated: 2026-12-07

---

## 1. Read order for a new session

1. This file (whole thing, ~5 min).
2. `CLAUDE-REF/repo-clean.md` — audit findings with status + the **Running log**
   (newest entries at the bottom = most recent history).
3. `CLAUDE-REF/test-accounts.md` — dummy logins, local DB commands, smoke-test checklist.
4. `git status` / `git log --oneline -10` to see what changed since this file was updated.

## 2. What the product is

**mesh.muses** (repo/company: Musadale Studio) — a studio for creative "muses":
create projects, group them into clusters, brainstorm (notes, checklist,
moodboard), list crew/resource needs, upload assets, and put projects
"out for call" to find collaborators. Public profiles, follows, muse search,
a CMS-driven homepage edited from `/admin`.

Project statuses: `planning` (private, "Work in progress") → `ongoing`,
`out_for_call`, `completed` (public, "My Projects"). Deleted projects go to a
30-day recycle bin (`deleted_at`).

Owner/user: Srija Rani. Started as a Lovable-generated app; cleaned up on
branch `repo-clean` (2026-11-30).

## 3. Stack & layout

Vite + React 18 + TypeScript · Tailwind + shadcn/ui (Radix) · Supabase
(auth, Postgres + RLS, storage, realtime) · Sonner toasts · next-themes ·
framer-motion · react-router v6 (`createBrowserRouter`, routes in `src/App.tsx`).
Deployed as an SPA (Vercel/Netlify rewrites).

```
src/
  pages/            route screens (ProjectEditor = /project/:id/:tab?)
  components/
    layout/         TopNav, MobileNav, MainLayout, ThemeToggle
    modals/         Login, Settings, CreateCluster, EditProfile, CommandPalette
    project/        editor tabs, ProjectCard, ImageCropModal, asset upload
    admin/          AdminUnlock (passkey/TOTP gate), AdminSecurity, TotpEnrollment
    search/         UserSearch (home), ExploreSearch (gallery)
    shared/         RichTextEditor, EmptyGridPlaceholder
    ui/             shadcn primitives (only the ones in use; add via npx shadcn@latest add)
  contexts/         AppContext (auth + modal/UI state + refreshProjects), ProfileContext
  hooks/            useAuth, useCMS, useMuseSearch, useClickOutside, useRequireAuthNavigate
  lib/
    projects.ts     ★ project types, status rules, shared queries (single source of truth)
    storage.ts      uploadToBucket + helpers
    auth.ts         signOut (robust)
    preview.ts      owner-only, auto-expiring editor live preview
    adminMfa.ts     admin MFA: gate state, passkey/TOTP enroll + verify, factor names
  integrations/supabase/  client.ts (env-driven), types.ts (HAND-WRITTEN, see below)
supabase/
  migrations/       timestamped only; baseline 20260301000000 rebuilds the full schema
  legacy-sql/       old ad-hoc scripts — history only, never re-run
  seed.sql          LOCAL dummy accounts + sample data
  config.toml       local stack config
scripts/local-env.mjs   writes .env.localdb from `supabase status`
scripts/security-check.mjs  32 RLS/storage/admin-MFA attack checks vs local DB (npm run test:security)
CLAUDE-REF/         Claude's notes (this file, repo-clean.md, test-accounts.md, live-rollout.md)
docs/legacy/        old setup docs (secrets redacted)
```

## 4. Conventions (follow these)

- Status → tab / public-private rules live ONLY in `src/lib/projects.ts`
  (`getWorkshelfTab`, `isProjectPublic`, `statusFilterForTab`, `toProjectItem`).
  The RLS policy in `security_hardening.sql` must match `isProjectPublic`.
- Grids select `PROJECT_CARD_COLUMNS`, never `select('*')`.
- Images → Supabase storage via `uploadToBucket`; store URLs only (never base64).
  Clean up files you orphan (`removePublicFiles`, `deleteProjectFiles`); delete
  the DB row first, files after.
- Upload paths must satisfy `can_upload_project_asset`: `<projectId>/…` or
  `banners|thumbnails|moodboard|cluster_covers/<uid>/…`; profile photos `<uid>-…`.
- After mutating projects call `refreshProjects()` (AppContext) — no page reloads.
- Members-only links use `useRequireAuthNavigate()` (opens login when signed out).
- Theme: `next-themes` only; use tokens (`bg-background`, `text-foreground`,
  `bg-foreground text-background`, `foreground/xx`). Literal white/black only on
  images, overlays or coloured buttons.
- Toasts: `import { toast } from "sonner"`.
- DB changes: new timestamped file in `supabase/migrations/`, idempotent SQL,
  then update `types.ts`.
- Admin = `profiles.is_admin` AND an MFA-verified session (JWT `aal` = `aal2`),
  enforced in `public.is_admin()`; gate every admin-only policy on it. There is
  NO admin password anymore (removed 2026-12-01). UI: `src/lib/adminMfa.ts`.
- Security-sensitive SQL: guard triggers are SECURITY INVOKER and check
  `auth.role()`; never use FOR ALL storage policies (they include INSERT).
  After any SQL/RLS change: `npm run db:reset` then `npm run test:security`.

## 5. How we work (user's rules — always follow)

- **Test every change** end-to-end with the dummy accounts on the **LOCAL**
  Supabase stack (`npm run db:start` + `npm run dev:local`), using the checklist in
  `test-accounts.md`. Never sign in against, or test on, the live project.
- **Log every new issue/decision** in `CLAUDE-REF/repo-clean.md` → Running log (dated).
- **Update this file** at the end of each session (Current state / Next up).
- Don't touch live data. Live account wipe was explicitly declined (2026-11-30).
  Destructive or live-DB actions: give the user SQL/steps; they run it.
- Commit only when the user says so; work on a branch, not `main`.
- The user likes a short plan, then action; explain findings plainly.

## 6. Environments

| | Live | Local (for testing) |
|---|---|---|
| Supabase | `kjpgcagmnjvsoqxzzdhv.supabase.co` | `http://127.0.0.1:54321` (Studio :54323) |
| Run site | `npm run dev` | `npm run dev:local` (Vite mode `localdb`) |
| Data | real users — hands off | seeded dummy data, `npm run db:reset` anytime |

Live DB status: the app's tables there were created by hand (legacy-sql). Four
new migrations are **NOT applied to live yet**: `schema_gaps`, `security_hardening`,
`review_fixes`, `admin_mfa`. Step-by-step plan (backup, read-only check, enable MFA in
the dashboard, apply in order, deploy code together, set is_admin, enroll passkey):
**`CLAUDE-REF/live-rollout.md`**. Until then, `/admin` on live denies everyone.

## 7. Machine notes (Windows 11 Home)

- Shell tools: Git Bash + PowerShell. No Python. Node 24.
- Docker Desktop does NOT auto-start after a reboot: launch
  `%LOCALAPPDATA%\Programs\DockerDesktop\Docker Desktop.exe` and wait for the engine.
- Docker Desktop is a per-user install: add
  `/c/Users/Admin/AppData/Local/Programs/DockerDesktop/resources/bin` to PATH in
  bash before `npx supabase …` / `docker …` if not found.
- DB shell: `docker exec supabase_db_kjpgcagmnjvsoqxzzdhv psql -U postgres -c "…"`.
- `package.json` is `"type": "module"` → ad-hoc Node scripts must be `.cjs`.
- Bash heredocs can mangle backslashes in JS regex strings; write scripts with
  the Write tool instead. `core.autocrlf=true` (LF→CRLF warnings are normal).
- Browser pane can't pick files; upload via JS `DataTransfer` on the file input.
- Browser pane can't complete a real passkey prompt (needs the user's device).
  Test admin MFA with TOTP (compute codes from the shown secret); passkey wiring
  can be probed with `mfa.enroll({factorType:'webauthn'})` + `mfa.challenge`.
- Local passkeys need `[auth.webauthn]` rp_id/rp_origins in supabase/config.toml;
  changing config.toml needs `supabase stop && supabase start`.

## 8. Commands

```
npm run db:start | db:reset | db:stop    local Supabase
npm run dev:local                         site on local DB
npm run typecheck | lint | test | build   checks (all must pass; lint: 0 errors)
npm run test:security                     security regression (local stack must be running)
```

## 9. Current state (update me)

- Branch `repo-clean` committed (f2d833b) and pushed to origin 2026-12-06; not merged to main.
- Supabase connector (claude.ai) currently sees only the user's portfolio projects, NOT
  kjpgcagmnjvsoqxzzdhv; it must be reconnected to the Musadale org before live DB work.
- Checks (2026-12-01): typecheck ✅ · unit tests 20/20 ✅ · build ✅ ·
  lint 0 errors / 14 warnings · `test:security` 32/32 ✅ (mutation-tested).
- Admin auth replaced: passkey / authenticator-app MFA, server-enforced (aal2);
  old admin password table + function deleted. Verified locally: enroll, unlock,
  wrong code, add/remove backup factor, visitor 404. Real passkey tap = user's device.
- Local DB freshly reset to the seed (clean dummy data, no MFA factors).
- Live (2026-12-07): the 4 migrations ARE applied (verified read-only). Pending: user runs
  the final cleanup + admin flag in the SQL Editor (migration 20261207000000_live_cleanup
  + is_admin for the owner account). Live MFA = TOTP only (no passkeys offered).
- Live DB access for Claude = Supabase dashboard in the browser pane (user signed in).
  READ via the SQL Editor is fine; WRITES to live are blocked by the permission
  classifier, so put the SQL in the editor and let the user click Run.

## 10. Next up (update me)

1. Open PR repo-clean -> main (after live DB is migrated, merge = deploy).
2. User: run the read-only check in live-rollout.md step 1 and share the output,
   so Claude can confirm the 4 migrations fit live before applying them.
3. User: live rollout (enable MFA in dashboard, apply migrations, deploy, set
   is_admin, create passkey + backup authenticator app).
4. Regenerate `types.ts` from the live DB (needs `npx supabase login`).
5. Optional: scheduled Edge Function for storage cleanup of cron-purged
   recycle-bin rows; route code-splitting (~970 kB bundle); 14 lint warnings.
