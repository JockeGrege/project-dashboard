import { collection, doc, getFirestore, onSnapshot } from '@react-native-firebase/firestore';

import {
  DEFAULT_SETTINGS,
  type Category,
  type Issue,
  type Project,
  type Settings,
} from '@core/domain';
import {
  toCategory,
  toIssue,
  toProject,
  toSettings,
  type DocSnap,
} from '@core/store/firestore-doc-mappers';
import type { Store, StoreSnapshot, StoreStatus } from '@core/store/store';

/**
 * The read half of the web app's `Store`, on Firestore's native Android SDK.
 * Mirrors the web `FirestoreStore` (src/store/firestore-store.ts): same four
 * listeners, same SDK-free document mappers, same tombstone filtering and
 * "ready once everything has loaded" rule. The native SDK keeps an on-device
 * cache, so after the first run listeners fire from cache before the network.
 *
 * Mutations come in Phase 2, when this grows into a full `Store`.
 */
export type StoreReader = Pick<Store, 'subscribe' | 'getSnapshot' | 'dispose'>;

type LoadKey = 'projects' | 'issues' | 'categories' | 'settings';

function mapById<T extends { id: string }>(
  docs: readonly DocSnap[],
  map: (snap: DocSnap) => T | null,
): Map<string, T> {
  const out = new Map<string, T>();
  for (const d of docs) {
    const item = map(d);
    if (item) out.set(item.id, item);
  }
  return out;
}

export class NativeFirestoreStore implements StoreReader {
  private projects = new Map<string, Project>();
  private issues = new Map<string, Issue>();
  private categories = new Map<string, Category>();
  private settings: Settings = { ...DEFAULT_SETTINGS };
  private loaded: Record<LoadKey, boolean> = {
    projects: false,
    issues: false,
    categories: false,
    settings: false,
  };
  private status: StoreStatus = 'loading';
  private errorText: string | undefined;
  private listeners = new Set<() => void>();
  private unsubs: (() => void)[] = [];
  private snapshot: StoreSnapshot;
  private dirty = false;

  constructor() {
    this.snapshot = this.build();
    this.attach();
  }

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
    const db = getFirestore();
    const onErr = (where: string) => (err: unknown) => {
      this.status = 'error';
      this.errorText = `Lost the connection to ${where}. ${
        err instanceof Error ? err.message : ''
      }`.trim();
      this.commit();
    };

    this.unsubs.push(
      onSnapshot(collection(db, 'projects'), {
        next: (snap) => {
          this.projects = mapById(snap.docs, toProject);
          this.markLoaded('projects');
        },
        error: onErr('projects'),
      }),
      onSnapshot(collection(db, 'issues'), {
        next: (snap) => {
          this.issues = mapById(snap.docs, toIssue);
          this.markLoaded('issues');
        },
        error: onErr('issues'),
      }),
      onSnapshot(collection(db, 'categories'), {
        next: (snap) => {
          this.categories = mapById(snap.docs, toCategory);
          this.markLoaded('categories');
        },
        error: onErr('categories'),
      }),
      onSnapshot(doc(db, 'meta', 'settings'), {
        next: (snap) => {
          this.settings = toSettings(snap.data());
          this.markLoaded('settings');
        },
        error: onErr('settings'),
      }),
    );
  }

  private markLoaded(key: LoadKey): void {
    this.loaded[key] = true;
    if (this.status !== 'error' && Object.values(this.loaded).every(Boolean)) {
      this.status = 'ready';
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
      categories: [...this.categories.values()].sort((a, b) => a.sortOrder - b.sortOrder),
      settings: this.settings,
      deletedIssueCount: allIssues.reduce((n, i) => (i.deletedAt !== null ? n + 1 : n), 0),
      status: this.status,
      ...(this.errorText ? { error: this.errorText } : {}),
    };
  }
}
