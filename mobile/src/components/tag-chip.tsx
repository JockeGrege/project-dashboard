import { StyleSheet, Text } from 'react-native';

import { TAG_META, type Tag } from '@core/domain';

import { Brand, BrandFont, BrandRadius, BrandTag } from '@/constants/brand';

/**
 * A tag as a filled pill (web: src/ui/TagChip.tsx). `null` is the outlined
 * "untagged" chip. Pills are reserved for tags so they never read as a
 * category accent (those are dots and edges only).
 */
export function TagChip({ tag }: { tag: Tag | null }) {
  if (tag === null) {
    return <Text style={[styles.chip, styles.untagged]}>untagged</Text>;
  }
  const colours = BrandTag[tag];
  return (
    <Text
      accessibilityHint={TAG_META[tag].meaning}
      style={[styles.chip, { color: colours.fg, backgroundColor: colours.bg }]}>
      {TAG_META[tag].label}
    </Text>
  );
}

const styles = StyleSheet.create({
  chip: {
    fontFamily: BrandFont.mono,
    fontSize: 12,
    letterSpacing: 12 * 0.02,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: BrandRadius.sm,
    overflow: 'hidden',
  },
  untagged: {
    color: Brand.untagged,
    borderWidth: 1,
    borderColor: Brand.rule,
  },
});
