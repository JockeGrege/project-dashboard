import { StyleSheet, Text, View } from 'react-native';

import type { CategoryGroup, Project } from '@core/domain';

import { ProjectTile } from '@/components/project-tile';
import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';

const BAY_PADDING = BrandSpace[4];
const MIN_TILE = 104;
const GAP = BrandSpace[3];

/**
 * One category in the board's category view (web: Dashboard `.bay`): a panel
 * whose top edge carries the category colour, a tab label riding that edge,
 * and the category's tiles inside — no corner dots, the edge says it.
 */
export function CategoryBay({
  group,
  width,
  onOpen,
  onActions,
  selectedIds,
}: {
  group: CategoryGroup;
  /** Outer width of the bay. */
  width: number;
  onOpen: (project: Project) => void;
  /** Long-press on a tile. */
  onActions: (project: Project) => void;
  /** Select mode when set: tiles show tick boxes and `onOpen` toggles. */
  selectedIds?: ReadonlySet<string> | null;
}) {
  const inner = width - 2 * BAY_PADDING - 2;
  const columns = Math.max(2, Math.floor((inner + GAP) / (MIN_TILE + GAP)));
  // Floored: the row wraps, so tiles that sum to exactly `inner` can overflow by
  // a sub-pixel and push the last column onto the next line.
  const tileWidth = Math.floor((inner - GAP * (columns - 1)) / columns);

  return (
    <View
      accessibilityLabel={group.label}
      style={[styles.bay, { borderTopColor: group.colour }]}>
      <Text style={styles.tab}>{group.label}</Text>
      {group.projects.length === 0 ? (
        <Text style={styles.empty}>No projects</Text>
      ) : (
        <View style={styles.grid}>
          {group.projects.map((p) => (
            <ProjectTile
              key={p.id}
              name={p.name}
              accent={null}
              width={tileWidth}
              inactive={p.lifecycle === 'inactive'}
              selecting={selectedIds != null}
              selected={selectedIds?.has(p.id) ?? false}
              onPress={() => onOpen(p)}
              onLongPress={() => onActions(p)}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  bay: {
    paddingTop: BrandSpace[5],
    paddingHorizontal: BAY_PADDING,
    paddingBottom: BAY_PADDING,
    backgroundColor: Brand.vault800,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderTopWidth: 2,
    borderRadius: BrandRadius.md,
  },
  tab: {
    position: 'absolute',
    top: -12,
    left: BAY_PADDING,
    paddingHorizontal: 8,
    paddingVertical: 2,
    fontFamily: BrandFont.mono,
    fontWeight: '500',
    fontSize: 11,
    letterSpacing: 11 * 0.14,
    textTransform: 'uppercase',
    color: Brand.ink300,
    backgroundColor: Brand.vault900,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: 999,
    overflow: 'hidden',
  },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: GAP },
  empty: { fontFamily: BrandFont.mono, fontSize: 12, color: Brand.ink500 },
});
