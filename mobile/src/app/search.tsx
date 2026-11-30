import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { FeedRow, Project } from '@core/domain';
import { monogram } from '@core/selectors/monogram';
import { search } from '@core/selectors/search';

import { TagChip } from '@/components/tag-chip';
import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';
import { useStore } from '@/data/store-provider';

type Result =
  | { key: string; kind: 'project'; project: Project }
  | { key: string; kind: 'issue'; row: FeedRow };

/**
 * Search across project names and issue text — native counterpart of the
 * web's ⌘K CommandSearch, on the shared `search` selector. An issue hit
 * carries its project, so a result stays actionable when the word you
 * searched was in the note rather than the project name.
 */
export default function SearchScreen() {
  const { projects, issues } = useStore();
  const [query, setQuery] = useState('');

  const results = useMemo<Result[]>(() => {
    const { projects: p, issues: i } = search(query, projects, issues);
    return [
      ...p.slice(0, 6).map((project) => ({ key: `p-${project.id}`, kind: 'project' as const, project })),
      ...i.slice(0, 8).map((row) => ({ key: `i-${row.issue.id}`, kind: 'issue' as const, row })),
    ];
  }, [query, projects, issues]);

  // Replace the search modal with the project, so Back returns to the board.
  // An issue hit passes the issue along, so the project screen scrolls to it.
  const open = (projectId: string, issueId?: string) =>
    router.replace({
      pathname: '/project/[id]',
      params: issueId ? { id: projectId, issue: issueId } : { id: projectId },
    });

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <View style={styles.bar}>
        <TextInput
          style={styles.input}
          value={query}
          onChangeText={setQuery}
          placeholder="Search projects and issues…"
          placeholderTextColor={Brand.ink500}
          autoFocus
          autoCorrect={false}
          returnKeyType="search"
          onSubmitEditing={() => {
            const first = results[0];
            if (first) open(first.kind === 'project' ? first.project.id : first.row.project.id);
          }}
          accessibilityLabel="Search"
          selectionColor={Brand.brass}
        />
        <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={8} style={styles.cancel}>
          <Text style={styles.cancelLabel}>Cancel</Text>
        </Pressable>
      </View>

      <FlatList
        data={results}
        keyExtractor={(r) => r.key}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          query.trim() ? <Text style={styles.empty}>Nothing matches “{query.trim()}”.</Text> : undefined
        }
        renderItem={({ item }) =>
          item.kind === 'project' ? (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${item.project.name} project`}
              onPress={() => open(item.project.id)}
              style={({ pressed }) => [styles.result, pressed && styles.pressed]}>
              <Text style={styles.mono}>{monogram(item.project.name)}</Text>
              <Text style={styles.text} numberOfLines={1}>
                {item.project.name}
              </Text>
              <Text style={styles.kind}>{item.project.lifecycle === 'archived' ? 'archived project' : 'project'}</Text>
            </Pressable>
          ) : (
            <Pressable
              accessibilityRole="button"
              onPress={() => open(item.row.project.id, item.row.issue.id)}
              style={({ pressed }) => [styles.result, styles.issueResult, pressed && styles.pressed]}>
              <Text
                style={[
                  styles.text,
                  item.row.issue.status === 'done' && styles.done,
                  item.row.issue.status === 'dismissed' && styles.dismissed,
                ]}
                numberOfLines={2}>
                {item.row.issue.text}
              </Text>
              <View style={styles.issueMeta}>
                <TagChip tag={item.row.issue.tag} />
                <Text style={styles.kind} numberOfLines={1}>
                  {item.row.project.name}
                  {item.row.project.lifecycle === 'archived' ? ' · archived' : ''}
                </Text>
              </View>
            </Pressable>
          )
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Brand.vault800 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: BrandSpace[3],
    padding: BrandSpace[4],
    borderBottomWidth: 1,
    borderBottomColor: Brand.rule,
  },
  input: {
    flex: 1,
    minHeight: 48,
    paddingHorizontal: BrandSpace[3],
    fontFamily: BrandFont.body,
    fontSize: 17,
    color: Brand.ink100,
    backgroundColor: Brand.vault700,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: BrandRadius.sm,
  },
  cancel: { minHeight: 48, justifyContent: 'center' },
  cancelLabel: { fontFamily: BrandFont.body, fontSize: 15, color: Brand.ink300 },
  list: { padding: BrandSpace[2] },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: BrandSpace[3],
    minHeight: 52,
    paddingHorizontal: BrandSpace[3],
    paddingVertical: BrandSpace[2],
    borderRadius: BrandRadius.sm,
  },
  issueResult: { flexDirection: 'column', alignItems: 'flex-start', gap: BrandSpace[2] },
  pressed: { backgroundColor: Brand.vault700 },
  mono: {
    fontFamily: BrandFont.mono,
    fontSize: 11,
    color: Brand.ink300,
    backgroundColor: Brand.vault600,
    borderRadius: 3,
    paddingHorizontal: 4,
    paddingVertical: 1,
    overflow: 'hidden',
  },
  text: { flexShrink: 1, fontFamily: BrandFont.body, fontSize: 15, lineHeight: 21, color: Brand.ink100 },
  done: { textDecorationLine: 'line-through', color: Brand.ink500 },
  dismissed: { color: Brand.ink500 },
  issueMeta: { flexDirection: 'row', alignItems: 'center', gap: BrandSpace[2] },
  kind: { marginLeft: 'auto', fontFamily: BrandFont.mono, fontSize: 12, color: Brand.ink500 },
  empty: { fontFamily: BrandFont.body, fontSize: 14, color: Brand.ink500, padding: BrandSpace[4] },
});
