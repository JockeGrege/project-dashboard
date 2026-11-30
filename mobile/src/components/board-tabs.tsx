import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Brand, BrandFont } from '@/constants/brand';

export type BoardTab = 'board' | 'archived';

/**
 * The board's section label, doubling as tabs (web: Dashboard/BoardTabs):
 * "projects", and "archived N" only while something is archived.
 */
export function BoardTabs({
  value,
  onChange,
  archivedCount,
}: {
  value: BoardTab;
  onChange: (tab: BoardTab) => void;
  archivedCount: number;
}) {
  if (archivedCount === 0) return <Text style={styles.label}>projects</Text>;
  return (
    <View style={styles.tabs} accessibilityRole="tablist">
      <Tab label="projects" selected={value === 'board'} onPress={() => onChange('board')} />
      <Tab
        label={`archived ${archivedCount}`}
        selected={value === 'archived'}
        onPress={() => onChange('archived')}
      />
    </View>
  );
}

function Tab({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      onPress={onPress}
      hitSlop={{ top: 12, bottom: 12, left: 6, right: 6 }}
      style={[styles.tab, selected && styles.tabSelected]}>
      <Text style={[styles.label, selected && styles.labelSelected]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tabs: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  tab: { paddingVertical: 4, borderBottomWidth: 1, borderBottomColor: 'transparent' },
  tabSelected: { borderBottomColor: Brand.ink500 },
  label: {
    fontFamily: BrandFont.mono,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 11 * 0.14,
    color: Brand.ink500,
  },
  labelSelected: { color: Brand.ink100 },
});
