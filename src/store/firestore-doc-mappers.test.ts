import { describe, expect, it } from "vitest";
import { DEFAULT_SETTINGS } from "@/domain";
import {
  toCategory,
  toIssue,
  toProject,
  toSettings,
  type DocFields,
} from "./firestore-doc-mappers";

const snap = (id: string, fields: DocFields) => ({ id, data: () => fields });

// Stands in for either SDK's Timestamp: the mappers only rely on toMillis().
const ts = (millis: number) => ({ toMillis: () => millis });

describe("firestore doc mappers", () => {
  it("maps a project, reading Timestamp-like values via toMillis()", () => {
    const project = toProject(
      snap("p1", {
        name: "Hypomone",
        category_id: "c1",
        repo_url: "https://github.com/x/y",
        links: [{ label: "console", url: "https://console.firebase.google.com" }],
        created_at: ts(1_000),
        updated_at: ts(2_000),
        deleted_at: null,
      }),
    );
    expect(project).toMatchObject({
      id: "p1",
      name: "Hypomone",
      categoryId: "c1",
      repoUrl: "https://github.com/x/y",
      createdAt: 1_000,
      updatedAt: 2_000,
      deletedAt: null,
    });
  });

  it("accepts plain epoch numbers as timestamps too", () => {
    const issue = toIssue(
      snap("i1", {
        project_id: "p1",
        text: "Fix the thing",
        status: "open",
        created_at: 5,
        updated_at: 6,
        resolved_at: null,
        deleted_at: 7,
      }),
    );
    expect(issue).toMatchObject({ createdAt: 5, updatedAt: 6, deletedAt: 7, tag: null });
  });

  it("reads lifecycle, treating a missing or unknown value as active", () => {
    const base = { name: "x", created_at: ts(1), updated_at: ts(1), deleted_at: null };
    expect(toProject(snap("old", base))?.lifecycle).toBe("active");
    expect(toProject(snap("a", { ...base, lifecycle: "archived" }))?.lifecycle).toBe("archived");
    expect(toProject(snap("i", { ...base, lifecycle: "inactive" }))?.lifecycle).toBe("inactive");
    expect(toProject(snap("f", { ...base, lifecycle: "frozen" }))?.lifecycle).toBe("active");
  });

  it("skips malformed documents instead of throwing", () => {
    expect(toIssue(snap("bad", { text: "no project id or status" }))).toBeNull();
  });

  it("maps a category, defaulting a missing sort order to 0", () => {
    expect(toCategory(snap("c1", { name: "Work", colour: "#7c8ca1" }))).toEqual({
      id: "c1",
      name: "Work",
      colour: "#7c8ca1",
      sortOrder: 0,
    });
  });

  it("fills each missing settings field from its default independently", () => {
    expect(toSettings({ sort_order: "name" })).toEqual({
      ...DEFAULT_SETTINGS,
      sortOrder: "name",
    });
    expect(toSettings(undefined)).toEqual(DEFAULT_SETTINGS);
    expect(toSettings({ sort_order: 42, view_mode: "nope" })).toEqual(DEFAULT_SETTINGS);
  });
});
