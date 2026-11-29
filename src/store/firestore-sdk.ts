import type { DocFields, DocSnap } from "./firestore-doc-mappers";

/**
 * The slice of Firestore that FirestoreStore needs, as a port. The web app
 * satisfies it with the Firebase Web SDK (src/firebase/firestore-sdk.ts), the
 * Android app with React Native Firebase (mobile/src/firebase/firestore-sdk.ts)
 * — so the adapter, and every business rule in it, exists once.
 *
 * References, timestamps and the database handle are opaque here: the adapter
 * only ever reads `id` off a document reference and passes the rest back to
 * the SDK that made them.
 */

export type FirestoreDb = unknown;
export type CollectionRef = object;
export interface DocRef {
  readonly id: string;
}
export type WriteData = Record<string, unknown>;

export interface FirestoreBatch {
  set(ref: DocRef, data: WriteData): void;
  update(ref: DocRef, data: WriteData): void;
  delete(ref: DocRef): void;
  commit(): Promise<void>;
}

export interface FirestoreSdk {
  collection(db: FirestoreDb, path: string): CollectionRef;
  doc(db: FirestoreDb, path: string, ...pathSegments: string[]): DocRef;
  /** A new document reference in `collection`, with an auto-generated id. */
  newDoc(collection: CollectionRef): DocRef;
  /** Live query of a whole collection. Returns the unsubscribe. */
  onCollection(
    ref: CollectionRef,
    next: (docs: readonly DocSnap[]) => void,
    error: (err: unknown) => void,
  ): () => void;
  /** Live single document; `undefined` data when it doesn't exist. */
  onDoc(
    ref: DocRef,
    next: (data: DocFields | undefined) => void,
    error: (err: unknown) => void,
  ): () => void;
  setDoc(ref: DocRef, data: WriteData, options?: { merge: boolean }): Promise<void>;
  updateDoc(ref: DocRef, data: WriteData): Promise<void>;
  writeBatch(db: FirestoreDb): FirestoreBatch;
  /** A Firestore Timestamp for the current moment. */
  now(): unknown;
  fromMillis(ms: number): unknown;
}
