import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Brand, BrandFont, BrandSpace } from '@/constants/brand';

export interface SnackbarOptions {
  /** A button in the snackbar, e.g. Undo. It stays up longer when set. */
  action?: { label: string; run: () => void };
}

type ShowFn = (message: string, options?: SnackbarOptions) => void;

const SnackbarContext = createContext<ShowFn | null>(null);

export function useSnackbar(): ShowFn {
  const fn = useContext(SnackbarContext);
  if (!fn) throw new Error('useSnackbar must be used within <SnackbarProvider>.');
  return fn;
}

const SHOW_MS = 2400;
const SHOW_WITH_ACTION_MS = 6000;
// Sits above the board's floating Add (bottom: sp6 + 8, ~48 tall), as on the web.
const LIFT = BrandSpace[6] + 8 + 48 + BrandSpace[3];

/**
 * The web toast's counterpart, with an optional action. ToastAndroid can't hold
 * a button, and Undo needs one. Mounted once above the navigator so it
 * survives leaving a screen (delete a project → back on the board → Undo).
 */
export function SnackbarProvider({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  const [current, setCurrent] = useState<({ message: string } & SnackbarOptions) | null>(null);
  const [opacity] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: true }).start(({ finished }) => {
      if (finished) setCurrent(null);
    });
  }, [opacity]);

  const show = useCallback<ShowFn>(
    (message, options = {}) => {
      if (timer.current) clearTimeout(timer.current);
      setCurrent({ message, ...options });
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }).start();
      timer.current = setTimeout(hide, options.action ? SHOW_WITH_ACTION_MS : SHOW_MS);
    },
    [hide, opacity],
  );

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return (
    <SnackbarContext.Provider value={show}>
      {children}
      {current ? (
        <View pointerEvents="box-none" style={[styles.host, { bottom: insets.bottom + LIFT }]}>
          <Animated.View accessibilityLiveRegion="polite" style={[styles.bar, { opacity }]}>
            <Text style={styles.message} numberOfLines={2}>
              {current.message}
            </Text>
            {current.action ? (
              <Pressable
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => {
                  current.action?.run();
                  hide();
                }}
                style={({ pressed }) => [styles.action, pressed && styles.actionPressed]}>
                <Text style={styles.actionLabel}>{current.action.label}</Text>
              </Pressable>
            ) : null}
          </Animated.View>
        </View>
      ) : null}
    </SnackbarContext.Provider>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', left: BrandSpace[4], right: BrandSpace[4], alignItems: 'center' },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: BrandSpace[3],
    maxWidth: '100%',
    minHeight: 44,
    paddingLeft: 18,
    paddingRight: 6,
    paddingVertical: 6,
    backgroundColor: Brand.vault600,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: 999,
    elevation: 8,
  },
  message: { flexShrink: 1, fontFamily: BrandFont.body, fontSize: 14, color: Brand.ink100, paddingVertical: 4 },
  action: {
    minHeight: 32,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: 999,
  },
  actionPressed: { borderColor: Brand.ink500 },
  actionLabel: {
    fontFamily: BrandFont.mono,
    fontSize: 12,
    letterSpacing: 12 * 0.14,
    textTransform: 'uppercase',
    color: Brand.ink100,
  },
});
