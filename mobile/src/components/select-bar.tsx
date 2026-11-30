import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { LifecycleAction } from '@core/selectors/lifecycle-actions';

import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';

/** Select mode's head (web: Dashboard/SelectBar's status side): count, pick all, Done. */
export function SelectHead({
  count,
  total,
  onSelectAll,
  onClear,
  onDone,
}: {
  count: number;
  total: number;
  onSelectAll: () => void;
  onClear: () => void;
  onDone: () => void;
}) {
  return (
    <View style={styles.head}>
      <Text style={styles.count} accessibilityLiveRegion="polite">
        {count === 0 ? 'Select projects' : `${count} selected`}
      </Text>
      <Text
        accessibilityRole="button"
        onPress={count < total ? onSelectAll : onClear}
        style={styles.link}
        suppressHighlighting>
        {count < total ? `Select all ${total}` : 'Clear'}
      </Text>
      <View style={styles.spacer} />
      <Pressable
        accessibilityRole="button"
        onPress={onDone}
        hitSlop={6}
        style={({ pressed }) => [styles.btn, styles.done, pressed && styles.pressed]}>
        <Text style={styles.btnLabel}>Done</Text>
      </Pressable>
    </View>
  );
}

/** Select mode's actions, pinned to the bottom where the floating Add sits. */
export function SelectActions({
  disabled,
  actions,
  onMove,
  onDelete,
  bottomInset,
}: {
  disabled: boolean;
  actions: readonly LifecycleAction[];
  onMove: (action: LifecycleAction) => void;
  onDelete: () => void;
  bottomInset: number;
}) {
  return (
    <View style={[styles.bar, { paddingBottom: bottomInset + BrandSpace[3] }]}>
      {actions.map((a) => (
        <Pressable
          key={a.label}
          accessibilityRole="button"
          accessibilityState={{ disabled }}
          disabled={disabled}
          onPress={() => onMove(a)}
          style={({ pressed }) => [styles.btn, styles.grow, disabled && styles.disabled, pressed && styles.pressed]}>
          <Text style={styles.btnLabel}>{a.label}</Text>
        </Pressable>
      ))}
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled }}
        disabled={disabled}
        onPress={onDelete}
        style={({ pressed }) => [styles.btn, styles.grow, disabled && styles.disabled, pressed && styles.pressed]}>
        <Text style={[styles.btnLabel, styles.danger]}>Delete…</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: BrandSpace[3], minHeight: 40 },
  count: {
    fontFamily: BrandFont.mono,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 11 * 0.14,
    color: Brand.ink100,
  },
  link: { fontFamily: BrandFont.body, fontSize: 14, color: Brand.ink300, textDecorationLine: 'underline', paddingVertical: 8 },
  spacer: { flex: 1 },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    gap: BrandSpace[2],
    paddingTop: BrandSpace[3],
    paddingHorizontal: BrandSpace[4],
    backgroundColor: Brand.vault800,
    borderTopWidth: 1,
    borderTopColor: Brand.rule,
  },
  btn: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: BrandRadius.sm,
  },
  grow: { flex: 1 },
  done: { backgroundColor: Brand.vault700, minHeight: 36 },
  pressed: { borderColor: Brand.ink500 },
  disabled: { opacity: 0.4 },
  btnLabel: {
    fontFamily: BrandFont.mono,
    fontSize: 12,
    letterSpacing: 12 * 0.14,
    textTransform: 'uppercase',
    color: Brand.ink100,
  },
  danger: { color: Brand.danger },
});
