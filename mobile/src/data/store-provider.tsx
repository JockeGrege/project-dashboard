import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';

import type { StoreSnapshot } from '@core/store/store';

import { NativeFirestoreStore, type StoreReader } from './native-firestore-store';

const StoreContext = createContext<StoreReader | null>(null);

/**
 * Opens the Firestore listeners. Mounted inside <AuthGate>, so it only ever
 * runs for the signed-in owner — the same ordering as the web app, where the
 * store is constructed only after the UID check.
 */
export function StoreProvider({ children }: { children: ReactNode }) {
  const store = useMemo(() => new NativeFirestoreStore(), []);
  useEffect(() => () => store.dispose(), [store]);
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

/** The live dataset, re-rendering on every change. Same contract as the web `useStore()`. */
export function useStore(): StoreSnapshot {
  const store = useContext(StoreContext);
  if (!store) throw new Error('useStore must be used inside <StoreProvider>.');
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}
