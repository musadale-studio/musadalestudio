# mesh.muses (Musadale Studio)

A studio for creative projects: muses create projects, group them into clusters,
brainstorm, list crew/resource needs, upload assets and put projects "out for call"
to find collaborators.

## Stack

- Vite + React 18 + TypeScript
- Tailwind CSS + shadcn/ui (Radix) components in `src/components/ui`
- Supabase: auth, Postgres (RLS), storage, realtime
- Deployed as a SPA (Vercel / Netlify rewrites to `index.html`)

## Getting started

```sh
npm install
cp .env.example .env.local   # optional; falls back to the project's public Supabase URL/key
npm run dev                  # http://localhost:8080
```

| Script              | What it does                     |
| ------------------- | -------------------------------- |
| `npm run dev`       | Dev server                       |
| `npm run build`     | Production build to `dist/`      |
| `npm run typecheck` | TypeScript check (no emit)       |
| `npm run lint`      | ESLint                           |
| `npm test`          | Vitest unit tests                |
| `npm run test:security` | Security regression checks (local DB only) |

## Local database & test accounts

Test against a local Supabase stack (needs Docker Desktop), never the live project:

```sh
npm run db:start    # local Supabase + migrations + seed (dummy accounts), writes .env.localdb
npm run dev:local   # site against the local database
npm run db:reset    # fresh local DB
```

Test accounts and the smoke-test checklist: `CLAUDE-REF/test-accounts.md`.

## Project layout

```
src/
  pages/                 Route screens (see src/App.tsx for the route table)
  components/
    layout/              TopNav, MobileNav, MainLayout, ThemeToggle
    modals/              Global modals (login, settings, clusters, command palette)
    project/             Project editor tabs, cards, crop + asset upload
    search/              Muse search UIs
    shared/              RichTextEditor, EmptyGridPlaceholder
    ui/                  shadcn/ui primitives (add more with `npx shadcn@latest add <name>`)
  contexts/              AppContext (auth + UI state), ProfileContext
  hooks/                 useAuth, useCMS, useMuseSearch, useClickOutside, useRequireAuthNavigate
  lib/
    projects.ts          Project types, status rules, shared queries  <- single source of truth
    storage.ts           Supabase storage upload helpers
  integrations/supabase  Client + Database types
supabase/
  migrations/            Timestamped migrations ONLY
  legacy-sql/            Old ad-hoc scripts kept for history — do not re-run
docs/legacy/             Old setup/troubleshooting notes
CLAUDE-REF/              Working notes / audit log (repo-clean.md)
```

## Conventions

- Project status rules (which Workshelf tab, public vs private) live in
  `src/lib/projects.ts`. Don't re-implement them in components.
- Images go to Supabase storage (`uploadToBucket`); store only URLs in the DB.
- Toasts: `import { toast } from "sonner"`.
- Theme: `next-themes` (`useTheme()`); `:root` is dark, `.light` overrides.
- Database changes: add a new timestamped file in `supabase/migrations/`.
- After schema changes regenerate types:
  `npx supabase gen types typescript --project-id kjpgcagmnjvsoqxzzdhv > src/integrations/supabase/types.ts`
