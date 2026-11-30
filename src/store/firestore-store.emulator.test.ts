import { afterAll, beforeEach, afterEach, describe, expect, it } from "vitest";
import {
  clearFirestore,
  makeStoreDb,
  teardownTestEnv,
  waitFor,
} from "@/test/emulator";
import { webFirestoreSdk } from "@/firebase/firestore-sdk";
import { FirestoreStore } from "./firestore-store";

/**
 * Integration tests against the Firebase Emulator Suite. Run with
 * `npm run test:emulator` (which boots the emulators around this file).
 */

let store: FirestoreStore;

beforeEach(async () => {
  await clearFirestore();
  store = new FirestoreStore(webFirestoreSdk, await makeStoreDb());
  await waitFor(() => store.getSnapshot().status === "ready");
});

afterEach(() => {
  store.dispose();
});

afterAll(async () => {
  await teardownTestEnv();
});

const snap = () => store.getSnapshot();

async function seedProject(name = "dashboard"): Promise<string> {
  const id = await store.createProject({
    name,
    categoryId: null,
    description: null,
    repoUrl: null,
    websiteUrl: null,
    hostMachine: null,
  });
  await waitFor(() => snap().projects.some((p) => p.id === id));
  return id;
}

describe("FirestoreStore (emulator)", () => {
  it("reports ready with an empty dataset", () => {
    expect(snap().status).toBe("ready");
    expect(snap().projects).toEqual([]);
  });

  it("round-trips a project through the listener", async () => {
    const id = await seedProject("core");
    const project = snap().projects.find((p) => p.id === id);
    expect(project?.name).toBe("core");
    expect(project?.createdAt).toBeTypeOf("number");
  });

  it("creates an optional first issue with the project", async () => {
    const id = await store.createProject({
      name: "sync",
      categoryId: null,
      description: null,
      repoUrl: null,
      websiteUrl: null,
      hostMachine: null,
      firstIssue: { text: "wire up CI", tag: "enhancement" },
    });
    await waitFor(() => snap().issues.some((i) => i.projectId === id));
    const issue = snap().issues.find((i) => i.projectId === id);
    expect(issue).toMatchObject({ text: "wire up CI", tag: "enhancement", status: "open" });
  });

  it("round-trips an issue's attachments, sanitised", async () => {
    const projectId = await seedProject();
    const issueId = await store.createIssue({
      projectId,
      text: "with a screenshot",
      tag: null,
      attachments: [
        "https://i.ibb.co/a.png",
        "https://i.ibb.co/a.png",
        "junk",
        "https://i.ibb.co/b.png",
      ],
    });
    await waitFor(() => snap().issues.some((i) => i.id === issueId));
    expect(snap().issues.find((i) => i.id === issueId)?.attachments).toEqual([
      "https://i.ibb.co/a.png",
      "https://i.ibb.co/b.png",
    ]);
  });

  it("defaults attachments to [] for an issue filed without any", async () => {
    const projectId = await seedProject();
    const issueId = await store.createIssue({ projectId, text: "plain", tag: null });
    await waitFor(() => snap().issues.some((i) => i.id === issueId));
    expect(snap().issues.find((i) => i.id === issueId)?.attachments).toEqual([]);
  });

  it("stamps and clears resolvedAt through setIssueStatus only", async () => {
    const projectId = await seedProject();
    const issueId = await store.createIssue({ projectId, text: "x", tag: null });
    await waitFor(() => snap().issues.some((i) => i.id === issueId));

    await store.setIssueStatus(issueId, "done");
    await waitFor(() => snap().issues.find((i) => i.id === issueId)?.status === "done");
    expect(snap().issues.find((i) => i.id === issueId)?.resolvedAt).toBeTypeOf("number");

    await store.setIssueStatus(issueId, "open");
    await waitFor(() => snap().issues.find((i) => i.id === issueId)?.status === "open");
    expect(snap().issues.find((i) => i.id === issueId)?.resolvedAt).toBeNull();

    // Ongoing is unresolved: no resolvedAt, and it round-trips through Firestore.
    await store.setIssueStatus(issueId, "ongoing");
    await waitFor(() => snap().issues.find((i) => i.id === issueId)?.status === "ongoing");
    expect(snap().issues.find((i) => i.id === issueId)?.resolvedAt).toBeNull();
  });

  it("soft-deletes an issue, then purge hard-deletes it and stamps lastPurgeAt", async () => {
    const projectId = await seedProject();
    const keep = await store.createIssue({ projectId, text: "keep", tag: null });
    const drop = await store.createIssue({ projectId, text: "drop", tag: null });
    await waitFor(() => snap().issues.length === 2);

    await store.deleteIssue(drop);
    await waitFor(() => snap().issues.length === 1);

    const removed = await store.purgeDeleted();
    expect(removed).toEqual({ issues: 1, projects: 0 });
    await waitFor(() => snap().settings.lastPurgeAt !== null);
    expect(snap().issues.map((i) => i.id)).toEqual([keep]);
  });

  it("cascades a project soft-delete to its issues", async () => {
    const projectId = await seedProject();
    await store.createIssue({ projectId, text: "a", tag: null });
    await waitFor(() => snap().issues.length === 1);

    await store.deleteProjects([projectId]);
    await waitFor(() => snap().projects.length === 0 && snap().issues.length === 0);
    expect(snap().deletedProjectCount).toBe(1);
  });

  it("round-trips lifecycle, defaulting to active", async () => {
    const a = await seedProject("a");
    const b = await seedProject("b");
    expect(snap().projects.every((p) => p.lifecycle === "active")).toBe(true);

    await store.setProjectLifecycle([a, b], "archived");
    await waitFor(() => snap().projects.every((p) => p.lifecycle === "archived"));
    await store.setProjectLifecycle([b], "inactive");
    await waitFor(() => snap().projects.find((p) => p.id === b)?.lifecycle === "inactive");
    expect(snap().projects.find((p) => p.id === a)?.lifecycle).toBe("archived");
  });

  it("undo restores a deleted project with only the issues deleted with it", async () => {
    const projectId = await seedProject();
    const earlier = await store.createIssue({ projectId, text: "earlier", tag: null });
    const kept = await store.createIssue({ projectId, text: "kept", tag: null });
    await waitFor(() => snap().issues.length === 2);
    const keptUpdatedAt = snap().issues.find((i) => i.id === kept)!.updatedAt;
    await store.deleteIssue(earlier);
    await waitFor(() => snap().issues.length === 1);
    // Different millisecond from the project delete below.
    await new Promise((r) => setTimeout(r, 5));

    await store.deleteProjects([projectId]);
    await waitFor(() => snap().projects.length === 0 && snap().issues.length === 0);

    await store.restoreProjects([projectId]);
    await waitFor(() => snap().projects.length === 1 && snap().issues.length === 1);
    expect(snap().issues.map((i) => i.id)).toEqual([kept]);
    expect(snap().deletedIssueCount).toBe(1);
    // Not activity: the issue's updatedAt is what it was before the delete.
    expect(snap().issues[0]!.updatedAt).toBe(keptUpdatedAt);
  });

  it("purges deleted projects and their issues", async () => {
    const keep = await seedProject("keep");
    const drop = await seedProject("drop");
    await store.createIssue({ projectId: drop, text: "x", tag: null });
    await waitFor(() => snap().issues.length === 1);
    await store.deleteProjects([drop]);
    await waitFor(() => snap().projects.length === 1);

    expect(await store.purgeDeleted()).toEqual({ issues: 1, projects: 1 });
    await waitFor(() => snap().deletedProjectCount === 0 && snap().deletedIssueCount === 0);
    expect(snap().projects.map((p) => p.id)).toEqual([keep]);
  });

  it("moves a deleted category's projects to Uncategorised", async () => {
    const categoryId = await store.createCategory({ name: "Work", colour: "#6fae82" });
    await waitFor(() => snap().categories.some((c) => c.id === categoryId));
    const projectId = await store.createProject({
      name: "dashboard",
      categoryId,
      description: null,
      repoUrl: null,
      websiteUrl: null,
      hostMachine: null,
    });
    await waitFor(() => snap().projects.some((p) => p.id === projectId));

    await store.deleteCategory(categoryId);
    await waitFor(() => snap().categories.length === 0);
    expect(snap().projects.find((p) => p.id === projectId)?.categoryId).toBeNull();
  });

  it("persists settings via the shared meta doc", async () => {
    await store.updateSettings({ viewMode: "category", cardsPerPage: 9 });
    await waitFor(() => snap().settings.viewMode === "category");
    expect(snap().settings.cardsPerPage).toBe(9);
  });
});
