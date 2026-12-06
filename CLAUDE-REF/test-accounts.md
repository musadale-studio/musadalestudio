# Test accounts & testing workflow

All testing (by Claude or humans) uses these dummy accounts against the LOCAL
Supabase stack only. They do not exist on the live project and must never be
created there. Live users/data are never touched for testing.

## Accounts (local stack only — seeded by `supabase/seed.sql`)

| Role                      | Email                        | Password           |
| ------------------------- | ---------------------------- | ------------------ |
| Test muse + admin         | muse.tester@musadale.test    | 1IkgP6O38FUHu3!7   |
| Visitor muse              | muse.visitor@musadale.test   | TqDiukjuUoFmFN!7   |

Admin panel (/admin) for muse.tester: no password. First visit asks you to set up a
passkey or an authenticator app; later visits unlock with it. `npm run db:reset`
wipes enrolled factors, so you set it up again after a reset. (Automated checks
enroll a throwaway authenticator factor through the API: see test:security.)

Seeded data: `home` CMS page; the visitor owns 3 projects (ongoing, out_for_call,
planning). The planning one must NOT be visible when signed in as the tester.

To change a password: edit `supabase/seed.sql` and this file, then `npm run db:reset`.

## One-time setup

1. Install Docker Desktop (https://www.docker.com/products/docker-desktop/) and start it.
2. `npm install`

## Every session

```
npm run db:start     # starts local Postgres/Auth/Storage, applies migrations + seed, writes .env.localdb
npm run dev:local    # the site, talking to the LOCAL database (http://localhost:8080)
```

- Local Supabase Studio (browse tables, users, storage): http://localhost:54323
- `npm run db:reset` — wipe the local DB and re-apply migrations + seed (fresh test accounts)
- `npm run db:stop` — stop the local stack
- `npm run test:security` — 28 automated permission/attack checks as the dummy users (run after any SQL/RLS change)
- `npm run dev` (no `:local`) still talks to the LIVE project — don't use it for testing.

## Smoke-test checklist (run after each change)

Signed out: home / about / gallery render; Discover & Calls open login; /admin redirects home.
As muse.tester:
- Sign in / sign out; profile shows "Tester Muse"; edit profile + photo upload
- Create project (title, brief, banner crop+upload, thumbnail crop+upload, mediums) -> save
- Brainstorm: notes, checklist, moodboard upload; Crew requirements; Assets upload + link
- Status changes move the project between Workshelf tabs (planning -> WIP; others -> My Projects)
- Create / edit cluster, move project into/out of cluster
- Delete -> recycle bin -> restore (incl. name-conflict path) -> permanent delete
- Light and dark theme on every page above
- /admin: first visit -> set up passkey / authenticator app; sign out + in -> unlock
  screen; wrong code rejected; Settings -> Security add/remove a method; visitor -> /404
As muse.visitor (or viewing visitor's profile as tester): public projects visible,
planning project hidden, follow/unfollow, muse search finds "Visitor Muse".
