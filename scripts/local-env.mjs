// Writes .env.localdb from the running local Supabase stack so `npm run dev:local`
// talks to the local database instead of the live project.
import { execSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const out = execSync("npx supabase status -o env", { encoding: "utf8" });
const vars = Object.fromEntries(
  out
    .split(/\r?\n/)
    .map((line) => line.match(/^([A-Z_]+)="?(.*?)"?$/))
    .filter(Boolean)
    .map((m) => [m[1], m[2]]),
);

const url = vars.API_URL;
const anonKey = vars.ANON_KEY ?? vars.PUBLISHABLE_KEY;
if (!url || !anonKey) {
  console.error("Could not read API_URL / ANON_KEY from `supabase status`. Is the local stack running (npm run db:start)?");
  process.exit(1);
}

writeFileSync(".env.localdb", `VITE_SUPABASE_URL=${url}\nVITE_SUPABASE_ANON_KEY=${anonKey}\n`);
console.log(`Wrote .env.localdb -> ${url}`);
