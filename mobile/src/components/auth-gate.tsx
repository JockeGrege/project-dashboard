import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';
import { onAuthChange, signInWithGoogle, signOut, type AuthState } from '@/firebase/auth';
import { getAppVersion } from '@/firebase/config';

// Native counterpart of the web app's src/app/AuthGate.tsx: nothing below the
// gate renders until the owner account is signed in.

interface SignedInUser {
  uid: string;
  email: string | null;
  signOut: () => Promise<void>;
}

const SignedInContext = createContext<SignedInUser | null>(null);

/** The signed-in owner. Only valid inside <AuthGate>. */
export function useSignedInUser(): SignedInUser {
  const user = useContext(SignedInContext);
  if (!user) throw new Error('useSignedInUser must be used inside <AuthGate>.');
  return user;
}

const INITIAL: AuthState = { uid: null, ready: false, unpinnedUid: null, email: null };

export function AuthGate({ children }: { children: ReactNode }) {
  const [auth, setAuth] = useState<AuthState>(INITIAL);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const insets = useSafeAreaInsets();

  useEffect(() => onAuthChange(setAuth), []);

  if (!auth.ready) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator color={Brand.ink500} />
        <Text style={styles.connecting}>Connecting…</Text>
      </View>
    );
  }

  const uid = auth.uid ?? auth.unpinnedUid;

  if (!uid) {
    const onPress = async () => {
      setSigningIn(true);
      setError(null);
      try {
        await signInWithGoogle();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Sign-in failed.');
      } finally {
        setSigningIn(false);
      }
    };

    return (
      <View style={styles.splash}>
        <View style={styles.card}>
          <Text style={styles.title}>Hypomone</Text>
          <Text style={styles.slogan}>Improve, never stop.</Text>
          <Text style={styles.sub}>Sign in to reach your board.</Text>
          <Pressable
            accessibilityRole="button"
            disabled={signingIn}
            onPress={onPress}
            style={({ pressed }) => [
              styles.signIn,
              pressed && styles.signInPressed,
              signingIn && styles.signInDisabled,
            ]}>
            <Text style={[styles.signInLabel, signingIn && styles.signInLabelDisabled]}>
              {signingIn ? 'Opening Google…' : 'Continue with Google'}
            </Text>
          </Pressable>
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </View>
        <Text style={[styles.version, { bottom: insets.bottom + BrandSpace[4] }]}>
          v{getAppVersion()}
        </Text>
      </View>
    );
  }

  return (
    <SignedInContext.Provider value={{ uid, email: auth.email, signOut }}>
      {auth.unpinnedUid ? (
        <SafeAreaView edges={['top']} style={styles.banner}>
          <Text style={styles.bannerText}>
            Signed in, but VITE_ALLOWED_UID isn’t set in the repo-root .env. Long-press to copy
            this UID, paste it there, then rebuild:
          </Text>
          <Text selectable style={styles.bannerUid}>
            {auth.unpinnedUid}
          </Text>
        </SafeAreaView>
      ) : null}
      {children}
    </SignedInContext.Provider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: BrandSpace[3],
    padding: BrandSpace[4],
    backgroundColor: Brand.vault900,
  },
  connecting: {
    color: Brand.ink500,
    fontFamily: BrandFont.mono,
    fontSize: 13,
  },
  card: {
    alignItems: 'center',
    gap: BrandSpace[3],
    paddingVertical: BrandSpace[7],
    paddingHorizontal: BrandSpace[6],
    backgroundColor: Brand.vault800,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: BrandRadius.lg,
    alignSelf: 'stretch',
    maxWidth: 420,
    marginHorizontal: 'auto',
  },
  title: {
    fontFamily: BrandFont.wordmark,
    fontWeight: '600',
    fontSize: 28,
    textTransform: 'uppercase',
    letterSpacing: 28 * 0.18,
    color: Brand.ink100,
  },
  slogan: {
    marginTop: -BrandSpace[1],
    fontWeight: '600',
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 11 * 0.24,
    color: Brand.brass,
  },
  sub: {
    fontFamily: BrandFont.body,
    marginTop: BrandSpace[2],
    color: Brand.ink300,
    fontSize: 15,
  },
  signIn: {
    marginTop: BrandSpace[2],
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: BrandSpace[5],
    backgroundColor: Brand.brass,
    borderRadius: BrandRadius.sm,
  },
  signInPressed: {
    backgroundColor: Brand.brassDim,
  },
  signInDisabled: {
    backgroundColor: Brand.vault600,
  },
  signInLabel: {
    fontFamily: BrandFont.body,
    fontSize: 15,
    fontWeight: '600',
    color: Brand.vault900,
  },
  signInLabelDisabled: {
    color: Brand.ink500,
  },
  error: {
    fontFamily: BrandFont.body,
    color: Brand.danger,
    fontSize: 14,
    textAlign: 'center',
  },
  version: {
    position: 'absolute',
    color: Brand.ink500,
    fontFamily: BrandFont.mono,
    fontSize: 12,
  },
  banner: {
    gap: BrandSpace[2],
    paddingHorizontal: BrandSpace[4],
    paddingBottom: BrandSpace[3],
    backgroundColor: Brand.vault800,
    borderBottomWidth: 1,
    borderBottomColor: Brand.brassDim,
  },
  bannerText: {
    fontFamily: BrandFont.body,
    color: Brand.ink300,
    fontSize: 13,
  },
  bannerUid: {
    color: Brand.ink100,
    fontFamily: BrandFont.mono,
    fontSize: 13,
  },
});
