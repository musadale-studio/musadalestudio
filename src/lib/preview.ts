/**
 * Live preview of unsaved editor changes for the project's public page.
 *
 * The editor writes its unsaved fields to localStorage; the public view (opened
 * by the owner in another tab) overlays them so the owner sees changes live.
 * Rules (see CLAUDE-REF/repo-clean.md R2):
 *  - only the project's owner ever sees a preview overlay;
 *  - the editor removes its preview when it closes, so discarded edits never
 *    linger and look "published";
 *  - leftovers (e.g. from a crashed tab) expire after PREVIEW_MAX_AGE_MS.
 */

const PREFIX = "preview_";
export const PREVIEW_MAX_AGE_MS = 6 * 60 * 60 * 1000;

export const previewKey = (projectId: string) => `${PREFIX}${projectId}`;

type PreviewPayload = Record<string, unknown> & { _savedAt?: number };

export function writePreview(projectId: string, fields: Record<string, unknown>): void {
  try {
    localStorage.setItem(previewKey(projectId), JSON.stringify({ ...fields, _savedAt: Date.now() }));
  } catch (err) {
    // Quota exceeded etc. — the preview is a nicety, never break the editor.
    console.warn("Could not store live preview:", err);
  }
}

export function clearPreview(projectId: string): void {
  try {
    localStorage.removeItem(previewKey(projectId));
  } catch {
    // ignore
  }
}

/**
 * Parses a stored preview (or `raw`, e.g. from a StorageEvent). Returns null and
 * removes it when it is missing, invalid or older than PREVIEW_MAX_AGE_MS.
 */
export function readPreview(projectId: string, raw?: string | null, now = Date.now()): Record<string, unknown> | null {
  const value = raw === undefined ? safeGet(previewKey(projectId)) : raw;
  if (!value) return null;

  let parsed: PreviewPayload;
  try {
    parsed = JSON.parse(value);
  } catch {
    clearPreview(projectId);
    return null;
  }

  if (typeof parsed?._savedAt !== "number" || now - parsed._savedAt > PREVIEW_MAX_AGE_MS) {
    clearPreview(projectId);
    return null;
  }

  const { _savedAt, ...fields } = parsed;
  void _savedAt;
  return fields;
}

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
