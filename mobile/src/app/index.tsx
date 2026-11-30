import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Project } from '@core/domain';
import { groupByCategory } from '@core/selectors/group-by-category';
import { recentOpenIssues } from '@core/selectors/recent-open-issues';
import { archivedProjects, boardProjects } from '@core/selectors/sort-projects';

import { AnvilMark } from '@/components/anvil-mark';
import { confirmDeleteProject, ProjectActionsSheet } from '@/components/project-actions-sheet';
import { ResolvedSwitch, SortButton, ViewToggle } from '@/components/board-controls';
import { BoardTabs, type BoardTab } from '@/components/board-tabs';
import { CategoryBay } from '@/components/category-bay';
import { FeedRow } from '@/components/feed-row';
import { NewProjectTile } from '@/components/new-project-tile';
import { useSignedInUser } from '@/components/auth-gate';
import { ProjectTile } from '@/components/project-tile';
import { Brand, BrandFont, BrandSpace } from '@/constants/brand';
import { useStore, useStoreApi } from '@/data/store-provider';
import { useProjectLifecycle } from '@/data/use-project-lifecycle';
import { getAppVersion } from '@/firebase/config';

// Same grid rule as the web dashboard at phone width:
// grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)).
const MIN_TILE = 104;
const GAP = BrandSpace[3];
const GUTTER = BrandSpace[4];
// Web: the floating Add sits at bottom: calc(var(--sp-6) + 8px + safe-area).
const FAB_LIFT = BrandSpace[6] + 8;

export default function BoardScreen() {
  const { projects, issues, categories, settings, status, error } = useStore();
  const store = useStoreApi();
  const user = useSignedInUser();
  const [showResolved, setShowResolved] = useState(false);
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  // Only the "activity" sort is time-adjacent, and it ignores `now` today; a
  // per-mount value keeps render pure.
  const [now] = useState(() => Date.now());
  // The project whose actions sheet is open (long-press on a tile).
  const [actionsFor, setActionsFor] = useState<Project | null>(null);
  const { move, remove } = useProjectLifecycle();

  const ordered = useMemo(
    () => boardProjects(projects, issues, settings.sortOrder, now),
    [projects, issues, settings.sortOrder, now],
  );
  const accentByCategory = useMemo(
    () => new Map(categories.map((c) => [c.id, c.colour])),
    [categories],
  );

  const archived = useMemo(() => archivedProjects(projects), [projects]);
  const [tabPick, setTabPick] = useState<BoardTab>('board');
  // With nothing archived (the last one restored) there's only the board.
  const tab: BoardTab = archived.length > 0 ? tabPick : 'board';
  const showArchived = tab === 'archived';
  // The head keeps the board controls' measured height on the Archived tab,
  // so switching tabs doesn't nudge the tabs or the grid.
  const [controlsHeight, setControlsHeight] = useState(0);

  const groups = useMemo(() => groupByCategory(ordered, categories), [ordered, categories]);
  const feed = useMemo(
    () => recentOpenIssues(issues, projects, { includeResolved: showResolved }),
    [issues, projects, showResolved],
  );

  const columns = Math.max(2, Math.floor((width - 2 * GUTTER + GAP) / (MIN_TILE + GAP)));
  const tileWidth = (width - 2 * GUTTER - GAP * (columns - 1)) / columns;
  const loading = status === 'loading' && ordered.length === 0;
  const flat = settings.viewMode === 'flat';
  const bottomPad = insets.bottom + FAB_LIFT + 72;

  const open = (project: Project) =>
    router.push({ pathname: '/project/[id]', params: { id: project.id } });

  // Web: the "projects" section head — view toggle + sort, both shared settings.
  const eyebrow = (
    <View style={styles.headBlock}>
      <View style={[styles.sectionHead, { minHeight: controlsHeight }]}>
        <BoardTabs value={tab} onChange={setTabPick} archivedCount={archived.length} />
        {showArchived ? null : (
          <View style={styles.controls} onLayout={(e) => setControlsHeight(e.nativeEvent.layout.height)}>
            <ViewToggle value={settings.viewMode} onChange={(viewMode) => void store.updateSettings({ viewMode })} />
            <SortButton
              value={settings.sortOrder}
              onChange={(sortOrder) => void store.updateSettings({ sortOrder })}
            />
          </View>
        )}
      </View>
      {showArchived ? (
        <Text style={styles.archivedNote}>
          Off the board and the feed, data kept. Long-press a project to restore or delete it.
        </Text>
      ) : null}
    </View>
  );
  // Web: the "recent · open issues · all projects" section, under the projects.
  const footer = (
    <View style={styles.feedSection}>
      <View style={styles.sectionHead}>
        <Text style={styles.eyebrow}>recent · open issues · all projects</Text>
        <ResolvedSwitch value={showResolved} onChange={setShowResolved} />
      </View>
      {feed.length === 0 ? (
        <Text style={styles.feedEmpty}>
          {showResolved ? 'No issues filed yet.' : "Nothing open. Every idea you've filed is done or dismissed."}
        </Text>
      ) : (
        feed.map((row) => <FeedRow key={row.issue.id} row={row} now={now} onPress={() => open(row.project)} />)
      )}
      <Text style={styles.footer}>
        {user.email ?? user.uid} · v{getAppVersion()} ·{' '}
        <Text style={styles.signOut} onPress={() => void user.signOut()}>
          sign out
        </Text>
      </Text>
    </View>
  );
  // The new-project tile is the flat grid's first cell, as on the web.
  // The Archived tab reuses the flat grid, without the new-project tile.
  const flatCells: (Project | 'new')[] = showArchived ? archived : ['new', ...ordered];

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <View style={styles.bar}>
        <View style={styles.wordmark}>
          <AnvilMark size={30} color={Brand.brass} />
          <Text style={styles.name}>Hypomone</Text>
        </View>
        <View style={styles.actions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Search"
            onPress={() => router.push('/search')}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}>
            <Text style={styles.icon}>⌕</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Settings"
            onPress={() => router.push('/settings')}
            style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}>
            <Text style={styles.icon}>⚙</Text>
          </Pressable>
        </View>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={Brand.ink500} />
          <Text style={styles.muted}>Loading your board…</Text>
        </View>
      ) : flat || showArchived ? (
        <FlatList
          key={`flat-${columns}-${tab}`}
          data={flatCells}
          keyExtractor={(cell) => (cell === 'new' ? 'new-project' : cell.id)}
          numColumns={columns}
          columnWrapperStyle={columns > 1 ? styles.row : undefined}
          contentContainerStyle={[styles.grid, { paddingBottom: bottomPad }]}
          ListHeaderComponent={eyebrow}
          renderItem={({ item }) =>
            item === 'new' ? (
              <NewProjectTile width={tileWidth} />
            ) : (
              <ProjectTile
                name={item.name}
                accent={item.categoryId ? (accentByCategory.get(item.categoryId) ?? null) : null}
                width={tileWidth}
                inactive={item.lifecycle === 'inactive'}
                onPress={() => open(item)}
                onLongPress={() => setActionsFor(item)}
              />
            )
          }
          ListFooterComponent={footer}
        />
      ) : (
        <FlatList
          key="category"
          data={groups}
          keyExtractor={(g) => g.key}
          contentContainerStyle={[styles.bays, { paddingBottom: bottomPad }]}
          ListHeaderComponent={
            <View style={styles.baysHeader}>
              {eyebrow}
              <NewProjectTile variant="row" />
            </View>
          }
          renderItem={({ item }) => (
            <CategoryBay group={item} width={width - 2 * GUTTER} onOpen={open} onActions={setActionsFor} />
          )}
          ListFooterComponent={footer}
        />
      )}

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Add an issue"
        onPress={() => router.push('/add')}
        style={({ pressed }) => [
          styles.fab,
          { bottom: insets.bottom + FAB_LIFT },
          pressed && styles.fabPressed,
        ]}>
        <Text style={styles.fabLabel}>+ Add</Text>
      </Pressable>

      {actionsFor ? (
        <ProjectActionsSheet
          project={actionsFor}
          onClose={() => setActionsFor(null)}
          onMove={(a) => void move([actionsFor], a)}
          onDelete={() => {
            const target = actionsFor;
            confirmDeleteProject(target, issues.filter((i) => i.projectId === target.id).length, () => {
              void remove([target]);
            });
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Brand.vault900 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: GUTTER,
    paddingVertical: BrandSpace[3],
    borderBottomWidth: 1,
    borderBottomColor: Brand.rule,
  },
  wordmark: { flexDirection: 'row', alignItems: 'center', gap: BrandSpace[3] },
  actions: { flexDirection: 'row', alignItems: 'center', gap: BrandSpace[2] },
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 8 },
  iconBtnPressed: { backgroundColor: Brand.vault700 },
  icon: { fontSize: 23, lineHeight: 28, color: Brand.ink300 },
  name: {
    fontFamily: BrandFont.wordmark,
    fontWeight: '600',
    fontSize: 15,
    textTransform: 'uppercase',
    letterSpacing: 15 * 0.12,
    color: Brand.ink100,
  },
  sectionHead: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    // With wrapping on, a minHeight's spare room goes below the line unless
    // the line itself is centred.
    alignContent: 'center',
    justifyContent: 'space-between',
    gap: BrandSpace[2],
    marginTop: BrandSpace[4],
  },
  controls: { flexDirection: 'row', alignItems: 'center', gap: BrandSpace[3] },
  headBlock: { gap: BrandSpace[2] },
  archivedNote: { fontFamily: BrandFont.body, fontSize: 13, lineHeight: 18, color: Brand.ink500 },
  feedSection: { marginTop: BrandSpace[5], gap: BrandSpace[1] },
  feedEmpty: { fontFamily: BrandFont.body, fontSize: 14, color: Brand.ink300, paddingVertical: BrandSpace[3] },
  eyebrow: {
    fontFamily: BrandFont.mono,
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 11 * 0.14,
    color: Brand.ink500,
  },
  error: {
    marginHorizontal: GUTTER,
    marginTop: BrandSpace[3],
    fontFamily: BrandFont.body,
    color: Brand.danger,
    fontSize: 13,
  },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: BrandSpace[3] },
  muted: { fontFamily: BrandFont.body, color: Brand.ink500, fontSize: 14 },
  grid: { paddingHorizontal: GUTTER, gap: GAP },
  // Bays sit further apart than tiles so each bay's tab clears the bay above.
  bays: { paddingHorizontal: GUTTER, gap: BrandSpace[5] + 4 },
  baysHeader: { gap: BrandSpace[3] },
  row: { gap: GAP },
  footer: {
    marginTop: BrandSpace[5],
    textAlign: 'center',
    fontFamily: BrandFont.mono,
    fontSize: 12,
    color: Brand.ink500,
  },
  signOut: { color: Brand.ink300, textDecorationLine: 'underline' },
  fab: {
    position: 'absolute',
    right: GUTTER,
    paddingHorizontal: 22,
    paddingVertical: 13,
    backgroundColor: Brand.brass,
    borderRadius: 999,
    elevation: 8,
    shadowColor: '#000',
  },
  fabPressed: { backgroundColor: Brand.brassDim },
  fabLabel: { fontFamily: BrandFont.body, fontWeight: '600', fontSize: 15, color: Brand.vault900 },
});
