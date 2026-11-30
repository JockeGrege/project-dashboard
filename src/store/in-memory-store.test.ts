import { beforeEach, describe, expect, it, vi } from "vitest";
import { InMemoryStore } from "./in-memory-store";

let clock = 1_000;
const tick = () => (clock += 1_000);

let store: InMemoryStore;
let ids = 0;

beforeEach(() => {
  clock = 1_000;
  ids = 0;
  store = new InMemoryStore({
    now: () => clock,
    newId: () => `id_${++ids}`,
  });
});

const seedProject = async () =>
  store.createProject({
    name: "dashboard",
    categoryId: null,
    description: null,
    repoUrl: null,
    websiteUrl: null,
    hostMachine: null,
  });

describe("InMemoryStore — snapshot", () => {
  it("starts ready with an empty dataset", () => {
    const snap = store.getSnapshot();
    expect(snap.status).toBe("ready");
    expect(snap.projects).toEqual([]);
    expect(snap.issues).toEqual([]);
  });

  it("returns a stable reference until a mutation happens", async () => {
    const a = store.getSnapshot();
    expect(store.getSnapshot()).toBe(a);
    await seedProject();
    expect(store.getSnapshot()).not.toBe(a);
  });

  it("notifies subscribers on mutation", async () => {
    const listener = vi.fn();
    store.subscribe(listener);
    await seedProject();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it("hides tombstoned issues and projects from the snapshot", async () => {
    const projectId = await seedProject();
    const issueId = await store.createIssue({
      projectId,
      text: "keep me",
      tag: null,
    });
    await store.deleteIssue(issueId);
    expect(store.getSnapshot().issues).toEqual([]);
  });

  it("counts deleted-issue tombstones for the purge line", async () => {
    const projectId = await seedProject();
    const a = await store.createIssue({ projectId, text: "a", tag: null });
    await store.createIssue({ projectId, text: "b", tag: null });
    expect(store.getSnapshot().deletedIssueCount).toBe(0);
    await store.deleteIssue(a);
    expect(store.getSnapshot().deletedIssueCount).toBe(1);
    await store.purgeDeleted();
    expect(store.getSnapshot().deletedIssueCount).toBe(0);
  });
});

describe("InMemoryStore — resolvedAt bookkeeping", () => {
  it("stamps resolvedAt when an open issue is resolved", async () => {
    const projectId = await seedProject();
    const id = await store.createIssue({ projectId, text: "x", tag: null });
    const at = tick();
    await store.setIssueStatus(id, "done");
    const issue = store.getSnapshot().issues.find((i) => i.id === id)!;
    expect(issue.status).toBe("done");
    expect(issue.resolvedAt).toBe(at);
  });

  it("clears resolvedAt when an issue is reopened", async () => {
    const projectId = await seedProject();
    const id = await store.createIssue({ projectId, text: "x", tag: null });
    await store.setIssueStatus(id, "dismissed");
    await store.setIssueStatus(id, "open");
    const issue = store.getSnapshot().issues.find((i) => i.id === id)!;
    expect(issue.resolvedAt).toBeNull();
  });

  it("does not move resolvedAt when switching done -> dismissed", async () => {
    const projectId = await seedProject();
    const id = await store.createIssue({ projectId, text: "x", tag: null });
    const firstResolve = tick();
    await store.setIssueStatus(id, "done");
    tick();
    await store.setIssueStatus(id, "dismissed");
    const issue = store.getSnapshot().issues.find((i) => i.id === id)!;
    expect(issue.status).toBe("dismissed");
    expect(issue.resolvedAt).toBe(firstResolve);
  });

  it("keeps an ongoing issue unresolved (resolvedAt stays null)", async () => {
    const projectId = await seedProject();
    const id = await store.createIssue({ projectId, text: "x", tag: null });
    await store.setIssueStatus(id, "ongoing");
    const issue = store.getSnapshot().issues.find((i) => i.id === id)!;
    expect(issue.status).toBe("ongoing");
    expect(issue.resolvedAt).toBeNull();
  });

  it("stamps resolvedAt when an ongoing issue is marked done", async () => {
    const projectId = await seedProject();
    const id = await store.createIssue({ projectId, text: "x", tag: null });
    await store.setIssueStatus(id, "ongoing");
    const at = tick();
    await store.setIssueStatus(id, "done");
    expect(store.getSnapshot().issues.find((i) => i.id === id)!.resolvedAt).toBe(at);
  });

  it("clears resolvedAt when a done issue goes back to ongoing", async () => {
    const projectId = await seedProject();
    const id = await store.createIssue({ projectId, text: "x", tag: null });
    await store.setIssueStatus(id, "done");
    await store.setIssueStatus(id, "ongoing");
    expect(store.getSnapshot().issues.find((i) => i.id === id)!.resolvedAt).toBeNull();
  });
});

describe("InMemoryStore — purge", () => {
  it("hard-deletes only tombstones and stamps lastPurgeAt", async () => {
    const projectId = await seedProject();
    const a = await store.createIssue({ projectId, text: "a", tag: null });
    await store.createIssue({ projectId, text: "b", tag: null });
    await store.deleteIssue(a);

    const at = tick();
    const removed = await store.purgeDeleted();

    expect(removed).toEqual({ issues: 1, projects: 0 });
    expect(store.getSnapshot().issues.map((i) => i.text)).toEqual(["b"]);
    expect(store.getSnapshot().settings.lastPurgeAt).toBe(at);
  });

  it("also removes deleted projects with their issues, for good", async () => {
    const keep = await seedProject();
    const drop = await seedProject();
    await store.createIssue({ projectId: drop, text: "gone", tag: null });
    await store.deleteProjects([drop]);
    expect(store.getSnapshot().deletedProjectCount).toBe(1);

    expect(await store.purgeDeleted()).toEqual({ issues: 1, projects: 1 });
    expect(store.getSnapshot().deletedProjectCount).toBe(0);
    expect(store.getSnapshot().projects.map((p) => p.id)).toEqual([keep]);

    // Purged means gone: there is nothing left to restore.
    await store.restoreProjects([drop]);
    expect(store.getSnapshot().projects.map((p) => p.id)).toEqual([keep]);
  });
});

describe("InMemoryStore — project lifecycle", () => {
  it("starts every project active", async () => {
    const id = await seedProject();
    expect(store.getSnapshot().projects.find((p) => p.id === id)!.lifecycle).toBe("active");
  });

  it("moves several projects at once and bumps updatedAt", async () => {
    const a = await seedProject();
    const b = await seedProject();
    const c = await seedProject();
    const at = tick();
    await store.setProjectLifecycle([a, b], "archived");
    const byId = new Map(store.getSnapshot().projects.map((p) => [p.id, p]));
    expect(byId.get(a)).toMatchObject({ lifecycle: "archived", updatedAt: at });
    expect(byId.get(b)!.lifecycle).toBe("archived");
    expect(byId.get(c)!.lifecycle).toBe("active");
  });

  it("keeps archived and inactive projects in the snapshot (selectors decide where they show)", async () => {
    const a = await seedProject();
    const b = await seedProject();
    await store.setProjectLifecycle([a], "inactive");
    await store.setProjectLifecycle([b], "archived");
    expect(store.getSnapshot().projects).toHaveLength(2);
  });

  it("restores an archived project as active", async () => {
    const id = await seedProject();
    await store.setProjectLifecycle([id], "archived");
    await store.setProjectLifecycle([id], "active");
    expect(store.getSnapshot().projects[0]!.lifecycle).toBe("active");
  });

  it("skips unknown and deleted ids instead of throwing", async () => {
    const id = await seedProject();
    await store.deleteProjects([id]);
    await expect(store.setProjectLifecycle([id, "nope"], "inactive")).resolves.toBeUndefined();
    await store.restoreProjects([id]);
    expect(store.getSnapshot().projects[0]!.lifecycle).toBe("active");
  });
});

describe("InMemoryStore — projects", () => {
  it("creates an optional first issue with the project", async () => {
    const projectId = await store.createProject({
      name: "core",
      categoryId: null,
      description: null,
      repoUrl: null,
      websiteUrl: null,
      hostMachine: null,
      firstIssue: { text: "wire up CI", tag: "enhancement" },
    });
    const issues = store.getSnapshot().issues;
    expect(issues).toHaveLength(1);
    expect(issues[0]!).toMatchObject({
      projectId,
      text: "wire up CI",
      tag: "enhancement",
      status: "open",
    });
  });

  it("cascades a soft delete to the project's issues", async () => {
    const projectId = await seedProject();
    await store.createIssue({ projectId, text: "a", tag: null });
    await store.deleteProjects([projectId]);
    const snap = store.getSnapshot();
    expect(snap.projects).toEqual([]);
    expect(snap.issues).toEqual([]);
    expect(snap.deletedProjectCount).toBe(1);
    expect(snap.deletedIssueCount).toBe(1);
  });

  it("deletes several projects at once, leaving the others", async () => {
    const a = await seedProject();
    const b = await seedProject();
    const c = await seedProject();
    await store.deleteProjects([a, c, "unknown"]);
    expect(store.getSnapshot().projects.map((p) => p.id)).toEqual([b]);
  });

  it("undo brings back the projects and only the issues deleted with them", async () => {
    const projectId = await seedProject();
    const other = await seedProject();
    const earlier = await store.createIssue({ projectId, text: "deleted before", tag: null });
    const open = await store.createIssue({ projectId, text: "open", tag: null });
    const done = await store.createIssue({ projectId, text: "done", tag: null });
    await store.setIssueStatus(done, "done");
    const untouched = await store.createIssue({ projectId: other, text: "elsewhere", tag: null });
    tick();
    await store.deleteIssue(earlier);
    tick();
    await store.deleteProjects([projectId]);
    tick();
    await store.restoreProjects([projectId]);

    const snap = store.getSnapshot();
    expect(snap.projects.map((p) => p.id).sort()).toEqual([projectId, other].sort());
    expect(snap.issues.map((i) => i.id).sort()).toEqual([open, done, untouched].sort());
    expect(snap.issues.find((i) => i.id === done)!.status).toBe("done");
    expect(snap.deletedIssueCount).toBe(1);
    expect(snap.deletedProjectCount).toBe(0);
  });

  it("delete + undo doesn't count as activity on the issues (board order is kept)", async () => {
    const projectId = await seedProject();
    const issueId = await store.createIssue({ projectId, text: "a", tag: null });
    const before = store.getSnapshot().issues.find((i) => i.id === issueId)!.updatedAt;
    tick();
    await store.deleteProjects([projectId]);
    tick();
    await store.restoreProjects([projectId]);
    expect(store.getSnapshot().issues.find((i) => i.id === issueId)!.updatedAt).toBe(before);
  });

  it("restores a project's lifecycle as it was before the delete", async () => {
    const id = await seedProject();
    await store.setProjectLifecycle([id], "inactive");
    await store.deleteProjects([id]);
    await store.restoreProjects([id]);
    expect(store.getSnapshot().projects[0]!.lifecycle).toBe("inactive");
  });

  it("starts a project with an empty link list and no notes", async () => {
    const projectId = await seedProject();
    const project = store.getSnapshot().projects.find((p) => p.id === projectId)!;
    expect(project.links).toEqual([]);
    expect(project.notes).toBeNull();
    expect(project.websiteUrl).toBeNull();
  });

  it("updates description, website, notes and a sanitised link list", async () => {
    const projectId = await seedProject();
    await store.updateProject(projectId, {
      description: "  a tracker  ",
      websiteUrl: "https://board.example.com",
      notes: "## Deploy\n- run it",
      links: [
        { label: " Console ", url: " https://console.example.com " },
        { label: "", url: "https://dropme.example.com" },
        { label: "Bad", url: "nope" },
      ],
    });
    const project = store.getSnapshot().projects.find((p) => p.id === projectId)!;
    expect(project.description).toBe("a tracker");
    expect(project.websiteUrl).toBe("https://board.example.com");
    expect(project.notes).toBe("## Deploy\n- run it");
    expect(project.links).toEqual([
      { label: "Console", url: "https://console.example.com" },
    ]);
  });

  it("rejects an issue on a missing project", async () => {
    await expect(
      store.createIssue({ projectId: "nope", text: "x", tag: null }),
    ).rejects.toThrow(/no project/i);
  });

  it("rejects empty text", async () => {
    const projectId = await seedProject();
    await expect(
      store.createIssue({ projectId, text: "   ", tag: null }),
    ).rejects.toThrow(/can't be empty/i);
  });
});

describe("InMemoryStore — attachments", () => {
  it("files an issue with a sanitised, capped attachment list", async () => {
    const projectId = await seedProject();
    const id = await store.createIssue({
      projectId,
      text: "screenshot attached",
      tag: null,
      attachments: [
        "https://i.ibb.co/a.png",
        "https://i.ibb.co/a.png", // duplicate — dropped
        "not-a-url", // junk — dropped
        "https://i.ibb.co/b.png",
      ],
    });
    const issue = store.getSnapshot().issues.find((i) => i.id === id)!;
    expect(issue.attachments).toEqual([
      "https://i.ibb.co/a.png",
      "https://i.ibb.co/b.png",
    ]);
  });

  it("defaults to an empty attachment list", async () => {
    const projectId = await seedProject();
    const id = await store.createIssue({ projectId, text: "no images", tag: null });
    const issue = store.getSnapshot().issues.find((i) => i.id === id)!;
    expect(issue.attachments).toEqual([]);
  });
});

describe("InMemoryStore — categories", () => {
  it("assigns an incrementing sortOrder", async () => {
    await store.createCategory({ name: "Work", colour: "#6fae82" });
    await store.createCategory({ name: "Personal", colour: "#8e8ad9" });
    expect(store.getSnapshot().categories.map((c) => c.sortOrder)).toEqual([
      0, 1,
    ]);
  });

  it("falls back to a valid colour when given a junk one", async () => {
    await store.createCategory({ name: "Work", colour: "not-a-colour" });
    expect(store.getSnapshot().categories[0]!.colour).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it("moves a deleted category's projects to Uncategorised", async () => {
    const categoryId = await store.createCategory({
      name: "Work",
      colour: "#6fae82",
    });
    const projectId = await store.createProject({
      name: "dashboard",
      categoryId,
      description: null,
      repoUrl: null,
      websiteUrl: null,
      hostMachine: null,
    });
    await store.deleteCategory(categoryId);
    const snap = store.getSnapshot();
    expect(snap.categories).toEqual([]);
    expect(snap.projects.find((p) => p.id === projectId)!.categoryId).toBeNull();
  });

  it("reorders categories by the given id list", async () => {
    const a = await store.createCategory({ name: "A", colour: "#6fae82" });
    const b = await store.createCategory({ name: "B", colour: "#8e8ad9" });
    const c = await store.createCategory({ name: "C", colour: "#c98a6b" });
    await store.reorderCategories([c, a, b]);
    expect(store.getSnapshot().categories.map((cat) => cat.name)).toEqual([
      "C",
      "A",
      "B",
    ]);
  });
});
