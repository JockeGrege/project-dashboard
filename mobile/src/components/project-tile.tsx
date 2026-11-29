import { Pressable, StyleSheet, Text, View } from 'react-native';

import { monogram } from '@core/selectors/monogram';

import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';

interface ProjectTileProps {
  name: string;
  /** Category colour, shown as a corner dot. */
  accent: string | null;
  width: number;
  onPress: () => void;
}

/**
 * Native counterpart of the web ProjectCard (src/ui/ProjectCard.tsx) at phone
 * width: monogram tile + name, category dot in the corner. The web hides the
 * repo/host line under 400px, so it's omitted here too. Tapping opens the
 * project screen.
 */
// A word longer than this doesn't fit the tile's text width at 13px and would
// break mid-word ("Portionskalkylat / or"); such names shrink to one line instead.
const MAX_WORD_CHARS = 11;

export function ProjectTile({ name, accent, width, onPress }: ProjectTileProps) {
  const hasLongWord = name.split(/\s+/).some((word) => word.length > MAX_WORD_CHARS);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name} project`}
      onPress={onPress}
      style={({ pressed }) => [styles.card, { width }, pressed && styles.cardPressed]}>
      {accent ? <View style={[styles.dot, { backgroundColor: accent }]} /> : null}
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{monogram(name)}</Text>
      </View>
      <Text
        style={styles.name}
        numberOfLines={hasLongWord ? 1 : 2}
        adjustsFontSizeToFit={hasLongWord}
        minimumFontScale={0.6}>
        {name}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: 'center',
    gap: BrandSpace[3],
    paddingVertical: BrandSpace[4],
    paddingHorizontal: BrandSpace[3],
    backgroundColor: Brand.vault700,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: BrandRadius.md,
  },
  cardPressed: {
    backgroundColor: Brand.vault600,
  },
  dot: {
    position: 'absolute',
    top: BrandSpace[2],
    right: BrandSpace[2],
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  avatar: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Brand.vault600,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: BrandRadius.sm,
  },
  avatarText: {
    fontFamily: BrandFont.mono,
    fontWeight: '500',
    fontSize: 22,
    letterSpacing: 22 * 0.04,
    color: Brand.ink100,
  },
  name: {
    fontFamily: BrandFont.body,
    fontSize: 13,
    color: Brand.ink300,
    textAlign: 'center',
  },
});
