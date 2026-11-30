import {
  DEFAULT_CATEGORY_COLOUR,
  DEFAULT_SETTINGS,
  MAX_NOTES_LENGTH,
  isCategoryColour,
  isUnresolved,
  type Category,
  type CategoryPatch,
  type Issue,
  type IssueStatus,
  type NewCategoryInput,
  type NewIssueInput,
  type NewProjectInput,
  type Project,
  type ProjectLifecycle,
  type ProjectPatch,
  type Settings,
  type Tag,
} from "@/domain";
import type { PurgeResult, Store, StoreSnapshot, StoreStatus } from "./store";
import type {
  FirestoreBatch,
  FirestoreDb,
  FirestoreSdk,
  WriteData,
} from "./firestore-sdk";
import {
  settingsToDoc,
  toCategory,
  toIssue,
  toProject,
  toSettings,
  type DocSnap,
} from "./firestore-doc-mappers";
import { normaliseText, sanitizeLinks } from "./project-links";
import { sanitizeImageUrls } from "./attachments";

const COL = {
  projects: "projects",
  issues: "issues",
  categories: "categories",
} as const;
const SETTINGS_DOC = ["meta", "settings"] as const;

/** Writes per batch: under Firestore's 500 limit, with headroom. */
const BATCH_SIZE = 400;

type LoadKey = "projects" | "issues" | "categories" | "settings";

/**
 * The production adapter. Holds the whole dataset in memory from four snapshot
 * listeners and derives nothing itself — selectors do that. Every rule the spec
 * defends (`resolvedAt` only in `setIssueStatus`, soft delete, one hard-delete
 * path, category reassignment on delete) lives here, mirrored from `InMemoryStore`.
 *
 * Shared by both apps: the Firestore SDK is injected (see ./firestore-sdk), so
 * the web passes the Firebase Web SDK and Android passes React Native Firebase.
 */
export class FirestoreStore implements Store {
  private readonly sdk: FirestoreSdk;
  private readonly db: FirestoreDb;

  private projects = new Map<string, Project>();
  private issues = new Map<string, Issue>();
  private categories = new Map<string, Category>();
  private settings: Settings = { ...DEFAULT_SETTINGS };

  private loaded = { projects: false, issues: false, categories: false, settings: false };
  private status: StoreStatus = "loading";
  private errorText: string | undefined;

  private listeners = new Set<() => void>();
  private unsubs: Array<() => void> = [];
  private snapshot: StoreSnapshot;
  private dirty = true;

  constructor(sdk: FirestoreSdk, db: FirestoreDb) {
    this.sdk = sdk;
    this.db = db;
    this.snapshot = this.build();
    this.attach();
  }

  // ---- useSyncExternalStore ----

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  getSnapshot = (): StoreSnapshot => {
    if (this.dirty) {
      this.snapshot = this.build();
      this.dirty = false;
    }
    return this.snapshot;
  };

  dispose = (): void => {
    this.unsubs.forEach((u) => u());
    this.unsubs = [];
    this.listeners.clear();
  };

  private attach(): void {
    const onErr = (where: string) => (err: unknown) => {
      this.status = "error";
      this.errorText = `Lost the connection to ${where}. ${
        err instanceof Error ? err.message : ""
      }`.trim();
      this.commit();
    };

    const { sdk, db } = this;
    this.unsubs.push(
      sdk.onCollection(
        sdk.collection(db, COL.projects),
        (docs) => {
          this.projects = mapById(docs, toProject);
          this.markLoaded("projects");
        },
        onErr("projects"),
      ),
      sdk.onCollection(
        sdk.collection(db, COL.issues),
        (docs) => {
          this.issues = mapById(docs, toIssue);
          this.markLoaded("issues");
        },
        onErr("issues"),
      ),
      sdk.onCollection(
        sdk.collection(db, COL.categories),
        (docs) => {
          this.categories = mapById(docs, toCategory);
          this.markLoaded("categories");
        },
        onErr("categories"),
      ),
      sdk.onDoc(
        sdk.doc(db, SETTINGS_DOC[0], SETTINGS_DOC[1]),
        (data) => {
          this.settings = toSettings(data);
          this.markLoaded("settings");
        },
        onErr("settings"),
      ),
    );
  }

  private markLoaded(key: LoadKey): void {
    this.loaded[key] = true;
    if (this.status !== "error" && Object.values(this.loaded).every(Boolean)) {
      this.status = "ready";
    }
    this.commit();
  }

  private commit(): void {
    this.dirty = true;
    for (const l of this.listeners) l();
  }

  private build(): StoreSnapshot {
    const allIssues = [...this.issues.values()];
    return {
      projects: [...this.projects.values()].filter((p) => p.deletedAt === null),
      issues: allIssues.filter((i) => i.deletedAt === null),
      categories: [...this.categories.values()].sort(
        (a, b) => a.sortOrder - b.sortOrder,
      ),
      settings: this.settings,
      deletedIssueCount: allIssues.reduce(
        (n, i) => (i.deletedAt !== null ? n + 1 : n),
        0,
      ),
      deletedProjectCount: [...this.projects.values()].reduce(
        (n, p) => (p.deletedAt !== null ? n + 1 : n),
        0,
      ),
      status: this.status,
      ...(this.errorText ? { error: this.errorText } : {}),
    };
  }

  private newRef(col: keyof typeof COL) {
    return this.sdk.newDoc(this.sdk.collection(this.db, COL[col]));
  }

  /** Applies many writes in as few batches as Firestore's limit allows. */
  private async commitInBatches(
    writes: ReadonlyArray<(batch: FirestoreBatch) => void>,
  ): Promise<void> {
    for (let i = 0; i < writes.length; i += BATCH_SIZE) {
      const batch = this.sdk.writeBatch(this.db);
      for (const write of writes.slice(i, i + BATCH_SIZE)) write(batch);
      await batch.commit();
    }
  }

  // ---- issues ----

  createIssue = async (input: NewIssueInput): Promise<string> => {
    const ref = this.newRef("issues");
    const nowTs = this.sdk.now();
    await this.sdk.setDoc(ref, {
      project_id: input.projectId,
      text: input.text.trim(),
      tag: input.tag,
      status: "open",
      attachments: sanitizeImageUrls(input.attachments ?? []),
      created_at: nowTs,
      updated_at: nowTs,
      resolved_at: null,
      deleted_at: null,
    });
    return ref.id;
  };

  updateIssueText = async (id: string, text: string): Promise<void> => {
    await this.sdk.updateDoc(this.sdk.doc(this.db,COL.issues, id), {
      text: text.trim(),
      updated_at: this.sdk.now(),
    });
  };

  setIssueTag = async (id: string, tag: Tag | null): Promise<void> => {
    await this.sdk.updateDoc(this.sdk.doc(this.db,COL.issues, id), {
      tag,
      updated_at: this.sdk.now(),
    });
  };

  setIssueStatus = async (id: string, status: IssueStatus): Promise<void> => {
    const current = this.issues.get(id);
    const nowTs = this.sdk.now();
    const patch: WriteData = { status, updated_at: nowTs };
    if (isUnresolved(status)) {
      patch.resolved_at = null;
    } else if (!current || isUnresolved(current.status)) {
      patch.resolved_at = nowTs;
    }
    await this.sdk.updateDoc(this.sdk.doc(this.db,COL.issues, id), patch);
  };

  deleteIssue = async (id: string): Promise<void> => {
    const nowTs = this.sdk.now();
    await this.sdk.updateDoc(this.sdk.doc(this.db,COL.issues, id), {
      deleted_at: nowTs,
      updated_at: nowTs,
    });
  };

  purgeDeleted = async (): Promise<PurgeResult> => {
    const issues = [...this.issues.values()].filter((i) => i.deletedAt !== null);
    const projects = [...this.projects.values()].filter(
      (p) => p.deletedAt !== null,
    );
    await this.commitInBatches([
      ...issues.map((issue) => (b: FirestoreBatch) =>
        b.delete(this.sdk.doc(this.db, COL.issues, issue.id)),
      ),
      ...projects.map((project) => (b: FirestoreBatch) =>
        b.delete(this.sdk.doc(this.db, COL.projects, project.id)),
      ),
    ]);
    await this.sdk.setDoc(
      this.sdk.doc(this.db, SETTINGS_DOC[0], SETTINGS_DOC[1]),
      { last_purge_at: this.sdk.now() },
      { merge: true },
    );
    return { issues: issues.length, projects: projects.length };
  };

  // ---- projects ----

  createProject = async (input: NewProjectInput): Promise<string> => {
    const batch = this.sdk.writeBatch(this.db);
    const projectRef = this.newRef("projects");
    const nowTs = this.sdk.now();
    batch.set(projectRef, {
      name: input.name.trim(),
      category_id: input.categoryId,
      description: normaliseText(input.description, 280),
      repo_url: input.repoUrl?.trim() ? input.repoUrl.trim() : null,
      website_url: input.websiteUrl?.trim() ? input.websiteUrl.trim() : null,
      host_machine: input.hostMachine?.trim() ? input.hostMachine.trim() : null,
      links: [],
      notes: null,
      lifecycle: "active",
      created_at: nowTs,
      updated_at: nowTs,
      deleted_at: null,
    });

    if (input.firstIssue && input.firstIssue.text.trim()) {
      batch.set(this.newRef("issues"), {
        project_id: projectRef.id,
        text: input.firstIssue.text.trim(),
        tag: input.firstIssue.tag,
        status: "open",
        attachments: [],
        created_at: nowTs,
        updated_at: nowTs,
        resolved_at: null,
        deleted_at: null,
      });
    }

    await batch.commit();
    return projectRef.id;
  };

  updateProject = async (id: string, patch: ProjectPatch): Promise<void> => {
    const out: WriteData = { updated_at: this.sdk.now() };
    if (patch.name !== undefined) out.name = patch.name.trim();
    if (patch.categoryId !== undefined) out.category_id = patch.categoryId;
    if (patch.description !== undefined) {
      out.description = normaliseText(patch.description, 280);
    }
    if (patch.repoUrl !== undefined) {
      out.repo_url = patch.repoUrl?.trim() ? patch.repoUrl.trim() : null;
    }
    if (patch.websiteUrl !== undefined) {
      out.website_url = patch.websiteUrl?.trim() ? patch.websiteUrl.trim() : null;
    }
    if (patch.hostMachine !== undefined) {
      out.host_machine = patch.hostMachine?.trim() ? patch.hostMachine.trim() : null;
    }
    if (patch.links !== undefined) {
      out.links = sanitizeLinks(patch.links);
    }
    if (patch.notes !== undefined) {
      out.notes = normaliseText(patch.notes, MAX_NOTES_LENGTH);
    }
    await this.sdk.updateDoc(this.sdk.doc(this.db,COL.projects, id), out);
  };

  setProjectLifecycle = async (
    ids: readonly string[],
    lifecycle: ProjectLifecycle,
  ): Promise<void> => {
    const nowTs = this.sdk.now();
    const live = ids.filter((id) => this.projects.get(id)?.deletedAt === null);
    await this.commitInBatches(
      live.map((id) => (b: FirestoreBatch) =>
        b.update(this.sdk.doc(this.db, COL.projects, id), {
          lifecycle,
          updated_at: nowTs,
        }),
      ),
    );
  };

  deleteProjects = async (ids: readonly string[]): Promise<void> => {
    // One stamp for every write, so restoreProjects can recognise the issues
    // that went with these projects.
    const nowTs = this.sdk.now();
    const stamp = { deleted_at: nowTs, updated_at: nowTs };
    const deleted = new Set(
      ids.filter((id) => this.projects.get(id)?.deletedAt === null),
    );
    const writes: Array<(b: FirestoreBatch) => void> = [...deleted].map(
      (id) => (b) => b.update(this.sdk.doc(this.db, COL.projects, id), stamp),
    );
    // Issues keep their updated_at: "last activity" sorting reads it, and
    // deleting (or undoing that) isn't work on the issue.
    for (const issue of this.issues.values()) {
      if (deleted.has(issue.projectId) && issue.deletedAt === null) {
        writes.push((b) =>
          b.update(this.sdk.doc(this.db, COL.issues, issue.id), { deleted_at: nowTs }),
        );
      }
    }
    await this.commitInBatches(writes);
  };

  restoreProjects = async (ids: readonly string[]): Promise<void> => {
    const nowTs = this.sdk.now();
    const back = { deleted_at: null, updated_at: nowTs };
    // project id -> the stamp its delete used
    const stamps = new Map<string, number>();
    for (const id of ids) {
      const deletedAt = this.projects.get(id)?.deletedAt;
      if (deletedAt != null) stamps.set(id, deletedAt);
    }
    const writes: Array<(b: FirestoreBatch) => void> = [...stamps.keys()].map(
      (id) => (b) => b.update(this.sdk.doc(this.db, COL.projects, id), back),
    );
    for (const issue of this.issues.values()) {
      const stamp = stamps.get(issue.projectId);
      if (stamp !== undefined && issue.deletedAt === stamp) {
        writes.push((b) =>
          b.update(this.sdk.doc(this.db, COL.issues, issue.id), { deleted_at: null }),
        );
      }
    }
    await this.commitInBatches(writes);
  };

  // ---- categories ----

  createCategory = async (input: NewCategoryInput): Promise<string> => {
    const colour = isCategoryColour(input.colour)
      ? input.colour
      : DEFAULT_CATEGORY_COLOUR;
    const nextOrder =
      [...this.categories.values()].reduce(
        (max, c) => Math.max(max, c.sortOrder),
        -1,
      ) + 1;
    const ref = this.newRef("categories");
    await this.sdk.setDoc(ref, {
      name: input.name.trim(),
      colour,
      sort_order: nextOrder,
    });
    return ref.id;
  };

  updateCategory = async (id: string, patch: CategoryPatch): Promise<void> => {
    const out: WriteData = {};
    if (patch.name !== undefined) out.name = patch.name.trim();
    if (patch.colour !== undefined && isCategoryColour(patch.colour)) {
      out.colour = patch.colour;
    }
    if (Object.keys(out).length > 0) {
      await this.sdk.updateDoc(this.sdk.doc(this.db,COL.categories, id), out);
    }
  };

  deleteCategory = async (id: string): Promise<void> => {
    const batch = this.sdk.writeBatch(this.db);
    const nowTs = this.sdk.now();
    for (const project of this.projects.values()) {
      if (project.categoryId === id) {
        batch.update(this.sdk.doc(this.db,COL.projects, project.id), {
          category_id: null,
          updated_at: nowTs,
        });
      }
    }
    batch.delete(this.sdk.doc(this.db,COL.categories, id));
    await batch.commit();
  };

  reorderCategories = async (orderedIds: readonly string[]): Promise<void> => {
    const batch = this.sdk.writeBatch(this.db);
    orderedIds.forEach((cid, index) => {
      batch.update(this.sdk.doc(this.db,COL.categories, cid), { sort_order: index });
    });
    await batch.commit();
  };

  // ---- settings ----

  updateSettings = async (patch: Partial<Settings>): Promise<void> => {
    await this.sdk.setDoc(
      this.sdk.doc(this.db, SETTINGS_DOC[0], SETTINGS_DOC[1]),
      settingsToDoc(patch, this.sdk.fromMillis),
      { merge: true },
    );
  };
}

function mapById<T extends { id: string }>(
  docs: readonly DocSnap[],
  map: (snap: DocSnap) => T | null,
): Map<string, T> {
  const out = new Map<string, T>();
  for (const snap of docs) {
    const value = map(snap);
    if (value) out.set(value.id, value);
  }
  return out;
}
