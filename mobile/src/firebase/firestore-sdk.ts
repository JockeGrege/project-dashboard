import {
  Timestamp,
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
  type CollectionReference,
  type DocumentData,
  type DocumentReference,
  type Firestore,
  type UpdateData,
} from '@react-native-firebase/firestore';

import type { FirestoreSdk } from '@core/store/firestore-sdk';

// React Native Firebase (Firestore's native Android SDK) behind the shared
// FirestoreStore's port — the counterpart of the web app's
// src/firebase/firestore-sdk.ts. The casts are safe: every reference passed in
// was created by this same object.

const asDb = (db: unknown) => db as Firestore;
const asDoc = (ref: unknown) => ref as DocumentReference;
const asCol = (ref: unknown) => ref as CollectionReference;
// Documents are untyped (DocumentData), as in the web adapter.
const asUpdate = (data: Record<string, unknown>) => data as UpdateData<DocumentData>;

export const nativeFirestoreSdk: FirestoreSdk = {
  collection: (db, path) => collection(asDb(db), path),
  doc: (db, path, ...segments) => doc(asDb(db), path, ...segments),
  newDoc: (col) => doc(asCol(col)),
  onCollection: (ref, next, error) =>
    onSnapshot(asCol(ref), { next: (snap) => next(snap.docs), error }),
  onDoc: (ref, next, error) =>
    onSnapshot(asDoc(ref), { next: (snap) => next(snap.data()), error }),
  setDoc: (ref, data, options) =>
    options ? setDoc(asDoc(ref), data, options) : setDoc(asDoc(ref), data),
  updateDoc: (ref, data) => updateDoc(asDoc(ref), asUpdate(data)),
  writeBatch: (db) => {
    const batch = writeBatch(asDb(db));
    return {
      set: (ref, data) => void batch.set(asDoc(ref), data),
      update: (ref, data) => void batch.update(asDoc(ref), asUpdate(data)),
      delete: (ref) => void batch.delete(asDoc(ref)),
      commit: () => batch.commit(),
    };
  },
  now: () => Timestamp.now(),
  fromMillis: (ms) => Timestamp.fromMillis(ms),
};
