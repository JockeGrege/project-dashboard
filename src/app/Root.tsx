import { useMemo } from "react";
import { RouterProvider } from "react-router-dom";
import { StoreProvider, type Store } from "@/store";
import { ImageUploaderProvider } from "@/uploads";
import { readRuntimeEnv } from "@/firebase/env";
import { createAppStore } from "./create-store";
import { createAppUploader } from "./create-uploader";
import { AuthGate } from "./AuthGate";
import { ToastProvider } from "./toast";
import { router } from "./router";
import { AccountContext, type Account } from "./account-context";

const NO_ACCOUNT: Account = { email: null, signOut: null };

function Shell({ store, account = NO_ACCOUNT }: { store: Store; account?: Account }) {
  const uploader = useMemo(() => createAppUploader(), []);
  return (
    <AccountContext.Provider value={account}>
    <StoreProvider store={store}>
      <ImageUploaderProvider uploader={uploader}>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </ImageUploaderProvider>
    </StoreProvider>
    </AccountContext.Provider>
  );
}

/**
 * Chooses the runtime path. In `memory` mode the app boots straight into the
 * seeded store; in `emulator`/`live` mode `AuthGate` handles Google sign-in and
 * the single-UID check before the Firestore-backed store is constructed.
 */
export function Root() {
  const target = readRuntimeEnv().target;
  const memoryStore = useMemo(
    () => (target === "memory" ? createAppStore() : null),
    [target],
  );

  if (memoryStore) return <Shell store={memoryStore} />;
  return <AuthGate render={(store, account) => <Shell store={store} account={account} />} />;
}
