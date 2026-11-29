import { Pressable, StyleSheet, Text, View } from 'react-native';

import { TAG_LIST, type Tag } from '@core/domain';

import { Brand, BrandFont, BrandRadius, BrandSpace, BrandTag } from '@/constants/brand';

/**
 * Native counterpart of the web's src/ui/TagPicker.tsx: four chips,
 * single-select, optional — tapping the active chip clears it.
 */
export function TagPicker({
  value,
  onChange,
  allowClear = false,
}: {
  value: Tag | null;
  onChange: (tag: Tag | null) => void;
  /** Show an explicit "none" chip. Off in capture flows, where no selection already means none. */
  allowClear?: boolean;
}) {
  return (
    <View style={styles.row} accessibilityRole="radiogroup" accessibilityLabel="Tag">
      {TAG_LIST.map((meta) => {
        const active = value === meta.tag;
        const colours = BrandTag[meta.tag];
        return (
          <Pressable
            key={meta.tag}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            accessibilityHint={meta.meaning}
            hitSlop={6}
            onPress={() => onChange(active ? null : meta.tag)}
            style={[
              styles.chip,
              { backgroundColor: colours.bg, borderColor: active ? colours.fg : 'transparent' },
              !active && styles.inactive,
            ]}>
            <Text style={[styles.label, { color: colours.fg }]}>{meta.label}</Text>
          </Pressable>
        );
      })}
      {allowClear ? (
        <Pressable
          accessibilityRole="radio"
          accessibilityState={{ checked: value === null }}
          hitSlop={6}
          onPress={() => onChange(null)}
          style={[
            styles.chip,
            styles.none,
            { borderColor: value === null ? Brand.ink500 : Brand.rule },
            value !== null && styles.inactive,
          ]}>
          <Text style={[styles.label, styles.noneLabel]}>none</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: BrandSpace[2],
  },
  chip: {
    borderWidth: 1,
    borderRadius: BrandRadius.sm,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  inactive: {
    opacity: 0.5,
  },
  none: {
    backgroundColor: 'transparent',
  },
  noneLabel: {
    color: Brand.untagged,
  },
  label: {
    fontFamily: BrandFont.mono,
    fontSize: 13,
    letterSpacing: 13 * 0.02,
  },
});
