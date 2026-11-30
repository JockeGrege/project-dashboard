import { Pressable, StyleSheet, Text, View } from 'react-native';

import { monogram } from '@core/selectors/monogram';

import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';

interface ProjectTileProps {
  name: string;
  /** Category colour, shown as a corner dot. */
  accent: string | null;
  width: number;
  onPress: () => void;
  /** Long-press: the project's actions without opening it. */
  onLongPress?: () => void;
  /** Select mode: show a tick box; `onPress` toggles. */
  selecting?: boolean;
  selected?: boolean;
  /** Paused project: dimmed, dashed and labelled (web ProjectCard `inactive`). */
  inactive?: boolean;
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

export function ProjectTile({
  name,
  accent,
  width,
  onPress,
  onLongPress,
  inactive = false,
  selecting = false,
  selected = false,
}: ProjectTileProps) {
  const hasLongWord = name.split(/\s+/).some((word) => word.length > MAX_WORD_CHARS);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${name} project${inactive ? ', inactive' : ''}`}
      accessibilityHint={selecting ? undefined : onLongPress ? 'Long-press for project actions' : undefined}
      accessibilityState={selecting ? { checked: selected } : undefined}
      onPress={onPress}
      onLongPress={selecting ? undefined : onLongPress}
      style={({ pressed }) => [
        styles.card,
        { width },
        inactive && styles.cardInactive,
        selected && styles.cardSelected,
        pressed && styles.cardPressed,
      ]}>
      {selecting ? (
        <View style={[styles.check, selected && styles.checkOn]}>
          {selected ? <Text style={styles.checkMark}>✓</Text> : null}
        </View>
      ) : null}
      {accent ? <View style={[styles.dot, { backgroundColor: accent }, inactive && styles.faded]} /> : null}
      <View style={[styles.avatar, inactive && styles.faded]}>
        <Text style={styles.avatarText}>{monogram(name)}</Text>
      </View>
      <Text
        style={[styles.name, inactive && styles.faded]}
        numberOfLines={hasLongWord ? 1 : 2}
        adjustsFontSizeToFit={hasLongWord}
        minimumFontScale={0.6}>
        {name}
      </Text>
      {inactive ? <Text style={styles.inactiveLabel}>inactive</Text> : null}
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
  cardSelected: {
    backgroundColor: Brand.vault600,
    borderColor: Brand.ink100,
    borderStyle: 'solid',
  },
  check: {
    position: 'absolute',
    top: BrandSpace[2],
    left: BrandSpace[2],
    width: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Brand.ink500,
    borderRadius: BrandRadius.sm,
  },
  checkOn: { backgroundColor: Brand.ink100, borderColor: Brand.ink100 },
  checkMark: { fontSize: 13, lineHeight: 15, color: Brand.vault900 },
  cardInactive: {
    backgroundColor: 'transparent',
    borderStyle: 'dashed',
  },
  faded: { opacity: 0.45 },
  inactiveLabel: {
    marginTop: -BrandSpace[2],
    fontFamily: BrandFont.mono,
    fontSize: 10,
    letterSpacing: 10 * 0.14,
    textTransform: 'uppercase',
    color: Brand.ink500,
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
