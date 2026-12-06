import { supabase } from "@/integrations/supabase/client";

export type StorageBucket = "project-assets" | "profile-photos";

/** File extension from a File name or MIME type, e.g. "jpg". */
function extensionFor(file: Blob, fallbackName?: string): string {
  const fromName = fallbackName?.includes(".") ? fallbackName.split(".").pop() : undefined;
  if (fromName) return fromName.toLowerCase();
  const fromType = file.type.split("/")[1];
  return fromType === "jpeg" ? "jpg" : fromType || "bin";
}

/**
 * Uploads a file/blob to a Supabase storage bucket and returns its public URL.
 * `folder` is a path prefix inside the bucket (no leading/trailing slash).
 */
export async function uploadToBucket(
  bucket: StorageBucket,
  folder: string,
  file: Blob,
  options: { fileName?: string; upsert?: boolean } = {},
): Promise<{ path: string; publicUrl: string }> {
  const originalName = options.fileName ?? (file instanceof File ? file.name : undefined);
  const name = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}.${extensionFor(file, originalName)}`;
  const path = folder ? `${folder}/${name}` : name;

  const { error } = await supabase.storage.from(bucket).upload(path, file, {
    upsert: options.upsert ?? false,
    contentType: file.type || undefined,
  });
  if (error) throw error;

  const {
    data: { publicUrl },
  } = supabase.storage.from(bucket).getPublicUrl(path);

  return { path, publicUrl };
}

/** Converts a data URL (e.g. canvas.toDataURL output) into a Blob. */
export async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const res = await fetch(dataUrl);
  return res.blob();
}

/** Reads a File as a data URL (for local preview / cropping only — never persist it). */
export function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

/**
 * Deletes the files behind these public URLs (ignores URLs that aren't in the
 * bucket, e.g. external links or old base64 images). Best effort: failures are
 * logged, never thrown, so cleanup can't break the action that triggered it.
 */
export async function removePublicFiles(bucket: StorageBucket, urls: (string | null | undefined)[]): Promise<void> {
  const paths = urls
    .filter((u): u is string => !!u)
    .map((u) => storagePathFromPublicUrl(bucket, u))
    .filter((p): p is string => !!p);
  if (paths.length === 0) return;

  const { error } = await supabase.storage.from(bucket).remove([...new Set(paths)]);
  if (error) console.warn("Storage cleanup failed:", error);
}

/** Deletes every file directly inside `folder` (best effort, like removePublicFiles). */
export async function removeFolder(bucket: StorageBucket, folder: string): Promise<void> {
  const { data, error } = await supabase.storage.from(bucket).list(folder, { limit: 1000 });
  if (error) {
    console.warn("Storage cleanup (list) failed:", error);
    return;
  }
  const paths = (data ?? []).filter((f) => f.id).map((f) => `${folder}/${f.name}`);
  if (paths.length === 0) return;
  const { error: removeError } = await supabase.storage.from(bucket).remove(paths);
  if (removeError) console.warn("Storage cleanup failed:", removeError);
}

/**
 * Extracts the object path inside `bucket` from one of its public URLs, or null
 * if the URL does not belong to that bucket.
 */
export function storagePathFromPublicUrl(bucket: StorageBucket, url: string): string | null {
  const marker = `/storage/v1/object/public/${bucket}/`;
  const idx = url.indexOf(marker);
  return idx === -1 ? null : decodeURIComponent(url.slice(idx + marker.length));
}
