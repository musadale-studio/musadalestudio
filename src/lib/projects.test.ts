import { describe, it, expect, vi } from "vitest";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

import {
  getWorkshelfTab,
  isProjectPublic,
  projectImageUrls,
  removedUrls,
  sameTitle,
  statusFilterForTab,
  toProjectItem,
} from "./projects";
import { storagePathFromPublicUrl } from "./storage";

describe("getWorkshelfTab", () => {
  it("puts planning / missing status in work-in-progress", () => {
    expect(getWorkshelfTab("planning")).toBe("work-in-progress");
    expect(getWorkshelfTab(null)).toBe("work-in-progress");
    expect(getWorkshelfTab(undefined)).toBe("work-in-progress");
  });

  it("puts ongoing, out_for_call and completed in my-projects", () => {
    expect(getWorkshelfTab("ongoing")).toBe("my-projects");
    expect(getWorkshelfTab("out_for_call")).toBe("my-projects");
    expect(getWorkshelfTab("completed")).toBe("my-projects");
  });
});

describe("isProjectPublic", () => {
  it("treats planning as private and the rest as public", () => {
    expect(isProjectPublic("planning")).toBe(false);
    expect(isProjectPublic(null)).toBe(false);
    expect(isProjectPublic("ongoing")).toBe(true);
    expect(isProjectPublic("out_for_call")).toBe(true);
    expect(isProjectPublic("completed")).toBe(true);
  });

  it("agrees with the workshelf tab rule", () => {
    for (const s of ["planning", "ongoing", "out_for_call", "completed", null]) {
      expect(isProjectPublic(s)).toBe(getWorkshelfTab(s) === "my-projects");
    }
  });
});

describe("statusFilterForTab", () => {
  it("builds Supabase or-filters per tab", () => {
    expect(statusFilterForTab("work-in-progress")).toBe("status.eq.planning,status.is.null");
    expect(statusFilterForTab("my-projects")).toBe("status.eq.ongoing,status.eq.out_for_call,status.eq.completed");
  });
});

describe("toProjectItem", () => {
  const base = { thumbnail: null, deleted_at: null, parent_id: null };

  it("maps a cluster and counts its live children", () => {
    const cluster = { ...base, id: "c1", title: "Cluster", status: "ongoing", is_cluster: true };
    const rows = [
      cluster,
      { ...base, id: "p1", title: "A", status: "ongoing", is_cluster: false, parent_id: "c1" },
      { ...base, id: "p2", title: "B", status: "ongoing", is_cluster: false, parent_id: "c1", deleted_at: "2026-01-01" },
    ];
    const item = toProjectItem(cluster, rows);
    expect(item).toMatchObject({ id: "c1", name: "Cluster", type: "cluster", count: 1, isPrivate: false });
  });

  it("marks planning projects private", () => {
    const item = toProjectItem({ ...base, id: "p", title: "P", status: "planning", is_cluster: false });
    expect(item.isPrivate).toBe(true);
    expect(item.type).toBe("project");
  });
});

describe("storagePathFromPublicUrl", () => {
  it("extracts the object path for the bucket", () => {
    const url = "https://x.supabase.co/storage/v1/object/public/project-assets/abc/123-file%20name.jpg";
    expect(storagePathFromPublicUrl("project-assets", url)).toBe("abc/123-file name.jpg");
  });

  it("returns null for other buckets or data URLs", () => {
    expect(storagePathFromPublicUrl("project-assets", "data:image/png;base64,AAA")).toBeNull();
    expect(
      storagePathFromPublicUrl("project-assets", "https://x.supabase.co/storage/v1/object/public/profile-photos/a.jpg"),
    ).toBeNull();
  });
});

describe("projectImageUrls / removedUrls", () => {
  it("collects thumbnail, banner and moodboard image URLs", () => {
    const urls = projectImageUrls({
      thumbnail: "t.jpg",
      banner_url: null,
      moodboard: [{ id: 1, src: "m1.jpg", name: "a" }, { id: 2, src: "", name: "b" }],
    });
    expect(urls).toEqual(["t.jpg", "m1.jpg"]);
  });

  it("tolerates a missing or malformed moodboard", () => {
    expect(projectImageUrls({ thumbnail: "t.jpg", moodboard: null })).toEqual(["t.jpg"]);
    expect(projectImageUrls({ moodboard: "oops" })).toEqual([]);
  });

  it("lists only URLs that a save dropped", () => {
    expect(removedUrls(["a", "b", "c", "a"], ["b", "d"])).toEqual(["a", "c"]);
    expect(removedUrls([], ["x"])).toEqual([]);
  });
});

describe("sameTitle", () => {
  it("is case- and whitespace-insensitive", () => {
    expect(sameTitle("  Draft Idea ", "draft idea")).toBe(true);
  });

  it("treats wildcard characters literally", () => {
    expect(sameTitle("A*", "Abc")).toBe(false);
    expect(sameTitle("100%", "100 percent")).toBe(false);
    expect(sameTitle("a_b", "axb")).toBe(false);
  });
});
