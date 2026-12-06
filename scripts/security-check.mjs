// Security regression checks against the LOCAL Supabase stack.
//
//   npm run db:start          (once)
//   npm run test:security
//
// Signs in as the seeded dummy accounts (see CLAUDE-REF/test-accounts.md) and
// tries things that must be allowed or refused. Cleans up after itself.
// Exits with code 1 if any check fails. Never point this at the live project.
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env.localdb", "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("="))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]),
);
const URL_ = env.VITE_SUPABASE_URL;
const ANON = env.VITE_SUPABASE_ANON_KEY;
if (!URL_ || !/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(URL_)) {
  console.error(`Refusing to run: VITE_SUPABASE_URL in .env.localdb is not a local address (${URL_}).`);
  process.exit(1);
}

const TESTER = { id: "11111111-1111-4111-8111-111111111111", email: "muse.tester@musadale.test", password: "1IkgP6O38FUHu3!7" };
const VISITOR = { id: "22222222-2222-4222-8222-222222222222", email: "muse.visitor@musadale.test", password: "TqDiukjuUoFmFN!7" };

let failures = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok || !detail ? "" : `  -> ${detail}`}`);
  if (!ok) failures++;
};

async function signIn({ email, password }) {
  const res = await fetch(`${URL_}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: ANON, "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const json = await res.json();
  if (!json.access_token) throw new Error(`sign-in failed for ${email}: ${JSON.stringify(json)}`);
  return json.access_token;
}

function api(token) {
  const headers = {
    apikey: ANON,
    Authorization: `Bearer ${token ?? ANON}`,
    "Content-Type": "application/json",
    Prefer: "return=representation",
  };
  const call = async (method, path, body) => {
    const res = await fetch(`${URL_}/rest/v1/${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }
    return { status: res.status, data };
  };
  const upload = async (path, bucket = "project-assets") => {
    const res = await fetch(`${URL_}/storage/v1/object/${bucket}/${path}`, {
      method: "POST",
      headers: { apikey: ANON, Authorization: `Bearer ${token}`, "Content-Type": "image/png" },
      body: new Uint8Array([137, 80, 78, 71]),
    });
    return res.status;
  };
  const remove = (path, bucket = "project-assets") =>
    fetch(`${URL_}/storage/v1/object/${bucket}/${path}`, {
      method: "DELETE",
      headers: { apikey: ANON, Authorization: `Bearer ${token}` },
    }).then((r) => r.status);
  return { get: (p) => call("GET", p), post: (p, b) => call("POST", p, b), patch: (p, b) => call("PATCH", p, b), del: (p) => call("DELETE", p), upload, remove };
}

// --- MFA helpers (authenticator-app factor, RFC 6238 TOTP) ----------------------

function base32Decode(input) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  let bits = "";
  for (const ch of input.replace(/=+$/, "").toUpperCase()) bits += alphabet.indexOf(ch).toString(2).padStart(5, "0");
  const bytes = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(bytes);
}

function totp(secret, now = Date.now()) {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(now / 1000 / 30)));
  const h = createHmac("sha1", base32Decode(secret)).update(counter).digest();
  const o = h[h.length - 1] & 0xf;
  const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1_000_000).padStart(6, "0");
}

async function authCall(token, method, path, body) {
  const res = await fetch(`${URL_}/auth/v1/${path}`, {
    method,
    headers: { apikey: ANON, Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  return { status: res.status, data: text ? JSON.parse(text) : null };
}

/** Enrolls a TOTP factor and verifies it; returns { factorId, aal2Token }. */
async function enrollTotp(token) {
  const enrolled = await authCall(token, "POST", "factors", { factor_type: "totp", friendly_name: `check-${Date.now()}` });
  if (!enrolled.data?.id) throw new Error("TOTP enroll failed: " + JSON.stringify(enrolled));
  const challenge = await authCall(token, "POST", `factors/${enrolled.data.id}/challenge`, {});
  const verified = await authCall(token, "POST", `factors/${enrolled.data.id}/verify`, {
    challenge_id: challenge.data.id,
    code: totp(enrolled.data.totp.secret),
  });
  if (!verified.data?.access_token) throw new Error("TOTP verify failed: " + JSON.stringify(verified));
  return { factorId: enrolled.data.id, aal2Token: verified.data.access_token };
}

const titles = (rows) => (Array.isArray(rows) ? rows.map((r) => r.title) : []);

const anon = api();
const tester = api(await signIn(TESTER));
const visitor = api(await signIn(VISITOR));

// --- Visibility -----------------------------------------------------------
const anonProjects = await anon.get("projects?select=title,status");
check("anon cannot see planning (private) projects", !titles(anonProjects.data).includes("Visitor Private Draft"), JSON.stringify(anonProjects.data));
check("anon can see public projects", titles(anonProjects.data).includes("Visitor Public Film"));

const testerView = await tester.get(`projects?select=id,title&user_id=eq.${VISITOR.id}`);
check("another muse cannot see a private project", !titles(testerView.data).includes("Visitor Private Draft"));
const publicFilm = testerView.data.find((r) => r.title === "Visitor Public Film");
check("seed data present (Visitor Public Film)", !!publicFilm);

const visitorOwn = await visitor.get(`projects?select=title&user_id=eq.${VISITOR.id}`);
check("owner sees their own private project", titles(visitorOwn.data).includes("Visitor Private Draft"));

// --- Writes to someone else's project --------------------------------------
const foreignEdit = await tester.patch(`projects?id=eq.${publicFilm.id}`, { title: "HACKED" });
check("non-member cannot edit another muse's project", Array.isArray(foreignEdit.data) && foreignEdit.data.length === 0, JSON.stringify(foreignEdit));

const foreignUpload = await tester.upload(`${publicFilm.id}/intrusion.png`);
check("non-member cannot upload into another project's folder", foreignUpload >= 400, `status ${foreignUpload}`);

// --- Collaborator rules (R1) -----------------------------------------------
const addMember = await visitor.post("project_members", { project_id: publicFilm.id, user_id: TESTER.id });
check("owner can add a collaborator", addMember.status === 201, JSON.stringify(addMember));

const collabEdit = await tester.patch(`projects?id=eq.${publicFilm.id}`, { brief: "edited by collaborator" });
check("collaborator can edit the project", collabEdit.status === 200 && collabEdit.data?.length === 1, JSON.stringify(collabEdit));

const takeover = await tester.patch(`projects?id=eq.${publicFilm.id}`, { user_id: TESTER.id });
check("collaborator cannot change the project owner", takeover.status === 403, JSON.stringify(takeover));

const collabPath = `${publicFilm.id}/collab-${Date.now()}.png`;
const memberUpload = await tester.upload(collabPath);
check("collaborator can upload into the project folder", memberUpload === 200, `status ${memberUpload}`);
await tester.remove(collabPath);

const ownerAfter = await visitor.get(`projects?select=user_id&id=eq.${publicFilm.id}`);
check("project still owned by its owner", ownerAfter.data?.[0]?.user_id === VISITOR.id);

// cleanup collaborator changes
await visitor.patch(`projects?id=eq.${publicFilm.id}`, { brief: "A public project owned by the visitor muse." });
await visitor.del(`project_members?project_id=eq.${publicFilm.id}&user_id=eq.${TESTER.id}`);

// --- Own storage folders (R5) ----------------------------------------------
const ownPath = `banners/${TESTER.id}/check-${Date.now()}.png`;
check("user can upload into their own banners folder", (await tester.upload(ownPath)) === 200);
await tester.remove(ownPath);
check("user cannot upload into someone else's banners folder", (await tester.upload(`banners/${VISITOR.id}/x-${Date.now()}.png`)) >= 400);
check("user cannot upload into an unknown top-level folder", (await tester.upload(`random/x-${Date.now()}.png`)) >= 400);

// --- Profile photos ---
const ownPhoto = `${TESTER.id}-${Date.now()}.png`;
check("user can upload their own profile photo", (await tester.upload(ownPhoto, "profile-photos")) === 200);
await tester.remove(ownPhoto, "profile-photos");
check("user cannot upload a photo named as someone else", (await tester.upload(`${VISITOR.id}-${Date.now()}.png`, "profile-photos")) >= 400);

// --- Admin role ------------------------------------------------------------
const escalate = await visitor.patch(`profiles?id=eq.${VISITOR.id}`, { is_admin: true });
check("user cannot make themselves admin", escalate.status === 403, JSON.stringify(escalate));
const ownEdit = await visitor.patch(`profiles?id=eq.${VISITOR.id}`, { location: "Somewhere" });
check("user can still edit their own profile", ownEdit.status === 200);
await visitor.patch(`profiles?id=eq.${VISITOR.id}`, { location: null });

// --- Admin = is_admin flag AND MFA-verified session (aal2) ---------------------
const testerToken = await signIn(TESTER);
const testerAal1 = api(testerToken);
check("admin account flag: tester true", (await testerAal1.post("rpc/is_admin_account", {})).data === true);
check("admin account flag: visitor false", (await visitor.post("rpc/is_admin_account", {})).data === false);
check("is_admin(): admin WITHOUT MFA is not admin", (await testerAal1.post("rpc/is_admin", {})).data === false);
check("is_admin(): visitor false", (await visitor.post("rpc/is_admin", {})).data === false);

const cmsNoMfa = await testerAal1.post("website_pages", { slug: `nomfa-${Date.now()}`, name: "x" });
check("admin WITHOUT MFA cannot write CMS content", cmsNoMfa.status >= 400, JSON.stringify(cmsNoMfa));
const cmsVisitor = await visitor.post("website_pages", { slug: `x-${Date.now()}`, name: "x" });
check("non-admin cannot write CMS content", cmsVisitor.status >= 400, JSON.stringify(cmsVisitor));
const cmsAnon = await anon.post("website_pages", { slug: `y-${Date.now()}`, name: "y" });
check("anon cannot write CMS content", cmsAnon.status >= 400);

// Admin verifies with a second factor -> aal2 -> admin rights
const testerMfa = await enrollTotp(testerToken);
const testerAal2 = api(testerMfa.aal2Token);
check("is_admin(): admin WITH MFA is admin", (await testerAal2.post("rpc/is_admin", {})).data === true);
const cmsAdmin = await testerAal2.post("website_pages", { slug: `admin-check-${Date.now()}`, name: "check" });
check("admin WITH MFA can write CMS content", cmsAdmin.status === 201, JSON.stringify(cmsAdmin));
if (cmsAdmin.data?.[0]?.id) await testerAal2.del(`website_pages?id=eq.${cmsAdmin.data[0].id}`);

// A non-admin completing MFA still isn't admin (the flag is required too)
const visitorToken = await signIn(VISITOR);
const visitorMfa = await enrollTotp(visitorToken);
check("non-admin WITH MFA is still not admin", (await api(visitorMfa.aal2Token).post("rpc/is_admin", {})).data === false);

// A wrong code is rejected
const badFactor = await authCall(testerMfa.aal2Token, "POST", `factors/${testerMfa.factorId}/challenge`, {});
const badVerify = await authCall(testerMfa.aal2Token, "POST", `factors/${testerMfa.factorId}/verify`, { challenge_id: badFactor.data?.id, code: "000000" });
check("wrong MFA code rejected", badVerify.status >= 400, JSON.stringify(badVerify));

// The old shared admin password is gone for good
const oldRpc = await testerAal2.post("rpc/verify_admin_password", { user_email: TESTER.email, plain_password: "anything" });
check("old admin password function no longer exists", oldRpc.status === 404, JSON.stringify(oldRpc));
const oldTable = await testerAal2.get("admin_credentials?select=*");
check("old admin_credentials table no longer exists", oldTable.status === 404, JSON.stringify(oldTable));

// cleanup: remove the factors this run enrolled
await authCall(testerMfa.aal2Token, "DELETE", `factors/${testerMfa.factorId}`);
await authCall(visitorMfa.aal2Token, "DELETE", `factors/${visitorMfa.factorId}`);

console.log(failures ? `\n${failures} check(s) FAILED` : "\nAll security checks passed");
process.exit(failures ? 1 : 0);
