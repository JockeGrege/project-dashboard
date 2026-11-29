import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithCredential,
  signOut as fbSignOut,
} from '@react-native-firebase/auth';
import {
  GoogleSignin,
  isErrorWithCode,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';

import { getAuthConfig } from './config';

// Native counterpart of the web app's src/firebase/auth.ts — same AuthState,
// same single-UID rule. Firestore's rules are the real guard; this is the
// defence-in-depth check that keeps a wrong account from even reaching a
// screen.

export interface AuthState {
  /** Signed-in owner's UID, or null. */
  uid: string | null;
  /** True once Firebase has reported the initial auth state. */
  ready: boolean;
  /**
   * Set when someone is signed in but no allowed UID is configured yet. The
   * app shows it so it can be pasted into the repo-root .env.
   */
  unpinnedUid: string | null;
  email: string | null;
}

let googleConfigured = false;

function ensureGoogleConfigured(): void {
  if (googleConfigured) return;
  const { googleWebClientId } = getAuthConfig();
  if (!googleWebClientId) {
    throw new Error(
      'No Google web client ID. mobile/google-services.json is missing or has no web OAuth client — re-download it from the Firebase console and rebuild.',
    );
  }
  GoogleSignin.configure({ webClientId: googleWebClientId });
  googleConfigured = true;
}

/** Resolves "cancelled" when the user backs out of the Google account picker. */
export async function signInWithGoogle(): Promise<'signed-in' | 'cancelled'> {
  ensureGoogleConfigured();
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) return 'cancelled';

    const { idToken } = response.data;
    if (!idToken) {
      throw new Error("Google didn't return an ID token. Check the web client ID in google-services.json.");
    }
    const { user } = await signInWithCredential(
      getAuth(),
      GoogleAuthProvider.credential(idToken),
    );

    const { allowedUid } = getAuthConfig();
    if (allowedUid !== null && user.uid !== allowedUid) {
      await signOut();
      throw new Error(
        `${user.email ?? 'That account'} isn't this board's owner account. Pick the account you use on the web app.`,
      );
    }
    return 'signed-in';
  } catch (err) {
    if (isErrorWithCode(err)) {
      if (err.code === statusCodes.SIGN_IN_CANCELLED) return 'cancelled';
      if (err.code === statusCodes.IN_PROGRESS) throw new Error('Sign-in is already in progress.');
      if (err.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        throw new Error('Google Play services is missing or out of date on this phone.');
      }
      // Android reports a SHA-1 / client ID mismatch as DEVELOPER_ERROR (code 10).
      if (String(err.code) === '10' || /DEVELOPER_ERROR/i.test(err.message)) {
        throw new Error(
          "Google rejected this build's signing key (DEVELOPER_ERROR). Its SHA-1 must be registered on the Android app in the Firebase console, and google-services.json re-downloaded.",
        );
      }
      throw new Error(`Sign-in failed (${err.code}): ${err.message}`);
    }
    throw err;
  }
}

export async function signOut(): Promise<void> {
  await fbSignOut(getAuth());
  // Also forget the Google account choice, or the next sign-in silently picks
  // the same account again — making it impossible to switch accounts.
  await GoogleSignin.signOut();
}

export function onAuthChange(listener: (state: AuthState) => void): () => void {
  const { allowedUid } = getAuthConfig();

  return onAuthStateChanged(getAuth(), (user) => {
    if (!user) {
      listener({ uid: null, ready: true, unpinnedUid: null, email: null });
      return;
    }
    if (allowedUid === null) {
      listener({ uid: user.uid, ready: true, unpinnedUid: user.uid, email: user.email });
      return;
    }
    if (user.uid !== allowedUid) {
      void signOut();
      listener({ uid: null, ready: true, unpinnedUid: null, email: null });
      return;
    }
    listener({ uid: user.uid, ready: true, unpinnedUid: null, email: user.email });
  });
}
