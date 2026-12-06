import { describe, it, expect, beforeEach } from "vitest";
import { PREVIEW_MAX_AGE_MS, clearPreview, previewKey, readPreview, writePreview } from "./preview";

describe("editor live preview", () => {
  beforeEach(() => localStorage.clear());

  it("round-trips fields and strips the timestamp", () => {
    writePreview("p1", { title: "Draft" });
    expect(readPreview("p1")).toEqual({ title: "Draft" });
  });

  it("clearPreview removes it", () => {
    writePreview("p1", { title: "Draft" });
    clearPreview("p1");
    expect(readPreview("p1")).toBeNull();
  });

  it("expires and deletes stale previews", () => {
    localStorage.setItem(previewKey("p1"), JSON.stringify({ title: "Old", _savedAt: Date.now() - PREVIEW_MAX_AGE_MS - 1 }));
    expect(readPreview("p1")).toBeNull();
    expect(localStorage.getItem(previewKey("p1"))).toBeNull();
  });

  it("ignores legacy previews without a timestamp and invalid JSON", () => {
    localStorage.setItem(previewKey("p1"), JSON.stringify({ title: "Legacy" }));
    expect(readPreview("p1")).toBeNull();
    expect(readPreview("p2", "{not json")).toBeNull();
  });
});
