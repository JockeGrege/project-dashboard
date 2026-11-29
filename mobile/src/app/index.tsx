import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { sortProjects } from '@core/selectors/sort-projects';

import { useSignedInUser } from '@/components/auth-gate';
import { ProjectTile } from '@/components/project-tile';
import { Brand, BrandSpace } from '@/constants/brand';
import { BottomTabInset } from '@/constants/theme';
import { useStore } from '@/data/store-provider';
import { getAppVersion } from '@/firebase/config';

// Same grid rule as the web dashboard at phone width:
// grid-template-columns: repeat(auto-fill, minmax(104px, 1fr)).
const MIN_TILE = 104;
const GAP = BrandSpace[3];
const GUTTER = BrandSpace[4];

const SORT_LABEL = { activity: 'by activity', name: 'by name', added: 'newest first' } as const;

export default function DashboardScreen() {
  const { projects, issues, categories, settings, status, error } = useStore();
  const user = useSignedInUser();
  const { width } = useWindowDimensions();
  // Only the "activity" sort is time-adjacent, and it ignores `now` today; a
  // per-mount value keeps render pure.
  const [now] = useState(() => Date.now());

  const ordered = useMemo(
    () => sortProjects(projects, issues, settings.sortOrder, now),
    [projects, issues, settings.sortOrder, now],
  );
  const accentByCategory = useMemo(
    () => new Map(categories.map((c) => [c.id, c.colour])),
    [categories],
  );

  const columns = Math.max(2, Math.floor((width - 2 * GUTTER + GAP) / (MIN_TILE + GAP)));
  const tileWidth = (width - 2 * GUTTER - GAP * (columns - 1)) / columns;
  const loading = status === 'loading' && ordered.length === 0;

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <View style={styles.header}>
        <Text style={styles.wordmark}>Hypomone</Text>
        <Text style={styles.eyebrow}>
          {ordered.length} {ordered.length === 1 ? 'project' : 'projects'} ·{' '}
          {SORT_LABEL[settings.sortOrder]}
        </Text>
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={Brand.ink500} />
          <Text style={styles.muted}>Loading your board…</Text>
        </View>
      ) : (
        <FlatList
          key={columns}
          data={ordered}
          keyExtractor={(p) => p.id}
          numColumns={columns}
          columnWrapperStyle={columns > 1 ? styles.row : undefined}
          contentContainerStyle={styles.grid}
          renderItem={({ item }) => (
            <ProjectTile
              name={item.name}
              accent={item.categoryId ? (accentByCategory.get(item.categoryId) ?? null) : null}
              width={tileWidth}
            />
          )}
          ListEmptyComponent={
            <Text style={[styles.muted, styles.empty]}>
              No projects yet. Add one on the web app and it appears here.
            </Text>
          }
          ListFooterComponent={
            <Text style={styles.footer}>
              {user.email ?? user.uid} · v{getAppVersion()} ·{' '}
              <Text style={styles.signOut} onPress={() => void user.signOut()}>
                sign out
              </Text>
            </Text>
          }
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Brand.vault900,
  },
  header: {
    gap: BrandSpace[1],
    paddingHorizontal: GUTTER,
    paddingTop: BrandSpace[3],
    paddingBottom: BrandSpace[4],
  },
  wordmark: {
    fontFamily: 'serif',
    fontWeight: '600',
    fontSize: 18,
    textTransform: 'uppercase',
    letterSpacing: 18 * 0.18,
    color: Brand.ink100,
  },
  eyebrow: {
    fontFamily: 'monospace',
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 12 * 0.06,
    color: Brand.ink500,
  },
  error: {
    marginHorizontal: GUTTER,
    marginBottom: BrandSpace[3],
    color: Brand.danger,
    fontSize: 13,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: BrandSpace[3],
  },
  muted: {
    color: Brand.ink500,
    fontSize: 14,
  },
  grid: {
    paddingHorizontal: GUTTER,
    paddingBottom: BottomTabInset + BrandSpace[5],
    gap: GAP,
  },
  row: {
    gap: GAP,
  },
  empty: {
    textAlign: 'center',
    marginTop: BrandSpace[6],
  },
  footer: {
    marginTop: BrandSpace[5],
    textAlign: 'center',
    fontFamily: 'monospace',
    fontSize: 12,
    color: Brand.ink500,
  },
  signOut: {
    color: Brand.ink300,
    textDecorationLine: 'underline',
  },
});
