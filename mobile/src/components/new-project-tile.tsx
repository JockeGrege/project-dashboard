import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';

/**
 * The "add a project" affordance (web: ui/NewProjectTile), shaped like a
 * project card so it reads as part of the grid. Deliberately quiet — brass is
 * reserved for adding an issue, the frequent action. `row` is the compact
 * version shown above the category bays, as on the web.
 */
export function NewProjectTile({ width, variant = 'tile' }: { width?: number; variant?: 'tile' | 'row' }) {
  const row = variant === 'row';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="New project"
      onPress={() => router.push('/new')}
      style={({ pressed }) => [
        styles.base,
        row ? styles.row : styles.tile,
        width !== undefined && { width },
        pressed && styles.pressed,
      ]}>
      <Text style={[styles.plus, row && styles.plusRow]}>+</Text>
      <Text style={styles.label}>New project</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Brand.rule,
    borderRadius: BrandRadius.md,
  },
  // No fixed height: the grid row stretches the tile to match its neighbours.
  // The floor only matters when it's alone (an empty board).
  tile: { minHeight: 110, gap: BrandSpace[2], paddingVertical: BrandSpace[4], paddingHorizontal: BrandSpace[3] },
  row: { flexDirection: 'row', gap: BrandSpace[2], minHeight: 48 },
  pressed: { backgroundColor: Brand.vault800, borderColor: Brand.ink500 },
  plus: { fontSize: 26, lineHeight: 30, fontWeight: '300', color: Brand.ink500 },
  plusRow: { fontSize: 20, lineHeight: 24 },
  label: { fontFamily: BrandFont.body, fontWeight: '600', fontSize: 13, color: Brand.ink500 },
});
