import { supabase } from "@/integrations/supabase/client";
import { removeFolder, removePublicFiles } from "@/lib/storage";

// ---------------------------------------------------------------------------
// Domain types
// ---------------------------------------------------------------------------

export type ProjectStatus = "planning" | "ongoing" | "out_for_call" | "completed";

export type WorkshelfTab = "work-in-progress" | "my-projects" | "recycle-bin";

export interface Requirement {
  id: string;
  text: string;
  done?: boolean;
}

export interface ChecklistItem {
  id: number;
  text: string;
  done: boolean;
}

export interface MoodImage {
  id: number;
  /** Public storage URL (older rows may still hold a base64 data URL). */
  src: string;
  name: string;
}

/** Shape used by project / cluster cards across Workshelf, Calls, Profile, ClusterView. */
export interface ProjectItem {
  id: string;
  name: string;
  count: number;
  isPrivate: boolean;
  type: "project" | "cluster";
  status?: ProjectStatus;
  thumbnail?: string;
  deleted_at?: string | null;
  parent_id?: string | null;
}

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------

export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  planning: "Planning",
  ongoing: "On-going",
  out_for_call: "Out for call",
  completed: "Completed",
};

export const MEDIUM_OPTIONS = [
  { value: "digital_art", label: "Digital Art" },
  { value: "3d_design", label: "3D Design" },
  { value: "animation", label: "Animation" },
  { value: "film_video", label: "Film & Video" },
  { value: "photography", label: "Photography" },
  { value: "graphic_design", label: "Graphic Design" },
  { value: "illustration", label: "Illustration" },
  { value: "music_sound", label: "Music & Sound" },
  { value: "architecture", label: "Architecture" },
  { value: "fashion", label: "Fashion" },
  { value: "game_design", label: "Game Design" },
  { value: "vr_ar", label: "VR/AR" },
  { value: "traditional_art", label: "Traditional Art" },
  { value: "writing", label: "Writing / Narrative" },
] as const;

/** Columns needed to render a project card. Avoids pulling notes/moodboard/etc. */
export const PROJECT_CARD_COLUMNS =
  "id, title, status, thumbnail, is_cluster, parent_id, deleted_at, created_at, user_id";

// ---------------------------------------------------------------------------
// Rules (single source of truth)
// ---------------------------------------------------------------------------

/** Statuses visible on the "My Projects" tab; everything else is "Work in progress". */
const MY_PROJECTS_STATUSES: ProjectStatus[] = ["ongoing", "out_for_call", "completed"];

/** Which Workshelf tab a (non-deleted) project with this status belongs to. */
export function getWorkshelfTab(status?: string | null): Exclude<WorkshelfTab, "recycle-bin"> {
  return status && MY_PROJECTS_STATUSES.includes(status as ProjectStatus) ? "my-projects" : "work-in-progress";
}

/**
 * Whether other people can see a project: "planning" (work in progress) is
 * private, ongoing / out_for_call / completed are public. Must stay in sync with
 * the `projects` SELECT policy in supabase/migrations/*_security_hardening.sql.
 */
export function isProjectPublic(status?: string | null): boolean {
  return !!status && MY_PROJECTS_STATUSES.includes(status as ProjectStatus);
}

/** Supabase `.or()` filter for projects/clusters belonging to a Workshelf tab. */
export function statusFilterForTab(tab: WorkshelfTab): string {
  return tab === "my-projects"
    ? MY_PROJECTS_STATUSES.map((s) => `status.eq.${s}`).join(",")
    : "status.eq.planning,status.is.null";
}

/** Map a `projects` row to the card shape. `allRows` is used to count cluster children. */
export function toProjectItem(
  row: {
    id: string;
    title: string;
    status: string | null;
    thumbnail: string | null;
    is_cluster: boolean | null;
    parent_id: string | null;
    deleted_at: string | null;
  },
  allRows: { parent_id: string | null; deleted_at: string | null }[] = [],
): ProjectItem {
  return {
    id: row.id,
    name: row.title,
    count: allRows.filter((r) => r.parent_id === row.id && !r.deleted_at).length,
    isPrivate: !isProjectPublic(row.status),
    type: row.is_cluster ? "cluster" : "project",
    status: (row.status as ProjectStatus) || undefined,
    thumbnail: row.thumbnail || undefined,
    deleted_at: row.deleted_at,
    parent_id: row.parent_id,
  };
}

/** Every image URL a project row references (thumbnail, banner, moodboard). */
export function projectImageUrls(p: {
  thumbnail?: string | null;
  banner_url?: string | null;
  moodboard?: unknown;
}): string[] {
  const mood = Array.isArray(p.moodboard) ? (p.moodboard as Partial<MoodImage>[]).map((m) => m?.src) : [];
  return [p.thumbnail, p.banner_url, ...mood].filter((u): u is string => typeof u === "string" && u.length > 0);
}

/** URLs present in `before` but no longer in `after` (files that can be deleted after a save). */
export function removedUrls(before: string[], after: string[]): string[] {
  const keep = new Set(after);
  return [...new Set(before)].filter((u) => !keep.has(u));
}

/** Case-insensitive, whitespace-trimmed title equality (no wildcard semantics). */
export function sameTitle(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

// ---------------------------------------------------------------------------
// Data helpers
// ---------------------------------------------------------------------------

export const RECYCLE_BIN_DAYS = 30;

/**
 * Permanently deletes the user's recycle-bin items older than RECYCLE_BIN_DAYS,
 * including their storage files. The database cron job does the same for rows
 * but cannot remove storage files, so the app does it first when the owner
 * visits their Workshelf. Best effort: errors are logged, not thrown.
 */
export async function purgeExpiredRecycleBin(userId: string): Promise<void> {
  const cutoff = new Date(Date.now() - RECYCLE_BIN_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const { data, error } = await supabase
    .from("projects")
    .select("id, thumbnail, banner_url, moodboard")
    .eq("user_id", userId)
    .not("deleted_at", "is", null)
    .lt("deleted_at", cutoff);
  if (error) {
    console.warn("Recycle bin purge failed:", error);
    return;
  }

  for (const row of data ?? []) {
    const { error: delErr } = await supabase.from("projects").delete().eq("id", row.id);
    if (delErr) {
      console.warn("Recycle bin purge failed:", delErr);
      continue;
    }
    await deleteProjectFiles(row.id, projectImageUrls(row));
  }
}

/** Reads the image URLs a saved project references (for cleanup after deleting it). */
export async function fetchProjectImageUrls(projectId: string): Promise<string[]> {
  const { data } = await supabase
    .from("projects")
    .select("thumbnail, banner_url, moodboard")
    .eq("id", projectId)
    .maybeSingle();
  return data ? projectImageUrls(data) : [];
}

/**
 * Deletes a permanently-deleted project's files from storage: its images and
 * everything in its asset folder (asset rows cascade; storage files don't).
 * Call AFTER the row delete succeeds, with URLs read before it.
 */
export async function deleteProjectFiles(projectId: string, imageUrls: string[]): Promise<void> {
  await removePublicFiles("project-assets", imageUrls);
  await removeFolder("project-assets", projectId);
}

/**
 * Returns true if the user already has a non-deleted project/cluster with this
 * title (case-insensitive), ignoring `excludeId`.
 */
export async function findDuplicateProjectTitle(
  userId: string,
  title: string,
  excludeId?: string | null,
): Promise<boolean> {
  // Compare in JS rather than with `ilike`: PostgREST treats %, _ and * in
  // patterns as wildcards, which made titles like "A*" collide with "Abc".
  let query = supabase.from("projects").select("id, title").eq("user_id", userId).is("deleted_at", null);
  if (excludeId) query = query.neq("id", excludeId);

  const { data, error } = await query;
  if (error) throw error;
  return (data ?? []).some((row) => sameTitle(row.title, title));
}
