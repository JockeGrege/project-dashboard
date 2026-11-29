import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PROJECT_SORTS, VIEW_MODES, type ProjectSort, type ViewMode } from '@core/domain';

import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';

export const SORT_LABELS: Record<ProjectSort, string> = {
  name: 'name',
  added: 'date added',
  activity: 'last activity',
};

/** The web's flat | category SegmentedToggle. */
export function ViewToggle({ value, onChange }: { value: ViewMode; onChange: (v: ViewMode) => void }) {
  return (
    <View style={styles.segs} accessibilityRole="radiogroup" accessibilityLabel="Project view">
      {VIEW_MODES.map((mode) => {
        const active = mode === value;
        return (
          <Pressable
            key={mode}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            onPress={() => onChange(mode)}
            style={[styles.seg, active && styles.segActive]}>
            <Text style={[styles.segLabel, active && styles.segLabelActive]}>{mode}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/** The web's SortMenu (a select there; a small bottom sheet here). */
export function SortButton({ value, onChange }: { value: ProjectSort; onChange: (v: ProjectSort) => void }) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Sort projects, currently ${SORT_LABELS[value]}`}
        onPress={() => setOpen(true)}
        hitSlop={6}
        style={styles.sortBtn}>
        <Text style={styles.sortLabel}>{SORT_LABELS[value]} ▾</Text>
      </Pressable>
      {open ? (
        <Modal transparent animationType="slide" onRequestClose={() => setOpen(false)} statusBarTranslucent>
          <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel="Close sort" />
          <View style={[styles.sheet, { paddingBottom: insets.bottom + BrandSpace[3] }]}>
            <Text style={styles.sheetTitle}>sort projects by</Text>
            {PROJECT_SORTS.map((sort) => (
              <Pressable
                key={sort}
                accessibilityRole="radio"
                accessibilityState={{ checked: sort === value }}
                onPress={() => {
                  onChange(sort);
                  setOpen(false);
                }}
                style={({ pressed }) => [styles.option, pressed && styles.optionPressed]}>
                <Text style={[styles.optionLabel, sort === value && styles.optionActive]}>{SORT_LABELS[sort]}</Text>
                {sort === value ? <Text style={styles.check}>✓</Text> : null}
              </Pressable>
            ))}
          </View>
        </Modal>
      ) : null}
    </>
  );
}

/** The web's "show resolved" Switch. */
export function ResolvedSwitch({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={styles.switchRow}>
      <Text style={styles.switchLabel}>show resolved</Text>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: Brand.vault600, true: Brand.brassDim }}
        thumbColor={value ? Brand.brass : Brand.ink300}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  segs: {
    flexDirection: 'row',
    padding: 3,
    gap: 2,
    backgroundColor: Brand.vault800,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: BrandRadius.sm,
  },
  seg: { minHeight: 34, justifyContent: 'center', paddingHorizontal: 10, borderRadius: 3 },
  segActive: { backgroundColor: Brand.vault600 },
  segLabel: { fontFamily: BrandFont.mono, fontSize: 12, color: Brand.ink500 },
  segLabelActive: { color: Brand.ink100 },
  sortBtn: { minHeight: 40, justifyContent: 'center' },
  sortLabel: { fontFamily: BrandFont.mono, fontSize: 12, color: Brand.ink300 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: {
    paddingTop: BrandSpace[3],
    paddingHorizontal: BrandSpace[2],
    backgroundColor: Brand.vault800,
    borderTopLeftRadius: BrandRadius.lg,
    borderTopRightRadius: BrandRadius.lg,
    borderTopWidth: 1,
    borderColor: Brand.rule,
  },
  sheetTitle: {
    paddingHorizontal: BrandSpace[3],
    paddingBottom: BrandSpace[2],
    fontFamily: BrandFont.mono,
    fontSize: 11,
    letterSpacing: 11 * 0.14,
    textTransform: 'uppercase',
    color: Brand.ink500,
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingHorizontal: BrandSpace[3],
    borderRadius: BrandRadius.sm,
  },
  optionPressed: { backgroundColor: Brand.vault700 },
  optionLabel: { flex: 1, fontFamily: BrandFont.body, fontSize: 16, color: Brand.ink300 },
  optionActive: { color: Brand.ink100 },
  check: { fontSize: 16, color: Brand.brass },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: BrandSpace[2] },
  switchLabel: { fontFamily: BrandFont.mono, fontSize: 12, color: Brand.ink500 },
});
