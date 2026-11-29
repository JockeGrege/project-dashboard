import { getFirestore } from '@react-native-firebase/firestore';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react';

import { FirestoreStore } from '@core/store/firestore-store';
import type { Store, StoreSnapshot } from '@core/store/store';

import { nativeFirestoreSdk } from '@/firebase/firestore-sdk';

const StoreContext = createContext<Store | null>(null);

/**
 * The web app's own FirestoreStore, driven by the native Firestore SDK — one
 * implementation of every read and write rule for both apps. Mounted inside
 * <AuthGate>, so listeners only open for the signed-in owner (same order as
 * the web). The native SDK keeps an on-device cache, so after the first run
 * the listeners fire from cache before the network answers.
 */
export function StoreProvider({ children }: { children: ReactNode }) {
  const store = useMemo(() => new FirestoreStore(nativeFirestoreSdk, getFirestore()), []);
  useEffect(() => () => store.dispose(), [store]);
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

function useStoreContext(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error('Store hooks must be used inside <StoreProvider>.');
  return store;
}

/** The live dataset, re-rendering on every change. Same contract as the web `useStore()`. */
export function useStore(): StoreSnapshot {
  const store = useStoreContext();
  return useSyncExternalStore(store.subscribe, store.getSnapshot);
}

/** The Store's mutations, for event handlers. Same contract as the web `useStoreApi()`. */
export function useStoreApi(): Store {
  return useStoreContext();
}
