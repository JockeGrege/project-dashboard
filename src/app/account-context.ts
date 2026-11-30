import { createContext, useContext } from "react";

export interface Account {
  /** Null in the offline demo (memory mode), where nobody signs in. */
  email: string | null;
  signOut: (() => void) | null;
}

export const AccountContext = createContext<Account>({ email: null, signOut: null });

/** Who's signed in, for the line under the feed (web counterpart of Android's footer). */
export const useAccount = (): Account => useContext(AccountContext);
