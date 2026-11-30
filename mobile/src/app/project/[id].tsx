import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Keyboard,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  ToastAndroid,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { ISSUE_STATUSES, TAG_LIST, type Issue, type IssueStatus, type TagFilter } from '@core/domain';
import { filterProjectIssues } from '@core/selectors/filter-project-issues';
import { monogram } from '@core/selectors/monogram';

import { IssueComposer } from '@/components/issue-composer';
import { IssueListRow } from '@/components/issue-list-row';
import { LifecycleBanner } from '@/components/lifecycle-banner';
import { LinkText } from '@/components/link-text';
import { confirmDeleteProjects, ProjectActionsSheet } from '@/components/project-actions-sheet';
import { ProjectDetailsPanel } from '@/components/project-details-panel';
import { STAMP_WIDTH } from '@/components/status-stamp';
import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';
import { useStore, useStoreApi } from '@/data/store-provider';
import { useProjectLifecycle } from '@/data/use-project-lifecycle';

const TAG_FILTERS: readonly { value: TagFilter; label: string }[] = [
  { value: 'all', label: 'all' },
  ...TAG_LIST.map((m) => ({ value: m.tag as TagFilter, label: m.label })),
  { value: 'untagged', label: 'untagged' },
];

const STATUS_FILTERS: readonly { value: IssueStatus | 'all'; label: string }[] = [
  { value: 'all', label: 'all' },
  ...ISSUE_STATUSES.map((s) => ({ value: s, label: s })),
];

// Ledger gutter: the rule sits on the right edge of the stamp column, as on the web.
const GUTTER_OFFSET = BrandSpace[2] + STAMP_WIDTH;

/** Native counterpart of the web's ProjectDetail screen. */
export default function ProjectScreen() {
  const { id = '', issue: target } = useLocalSearchParams<{ id: string; issue?: string }>();
  const { projects, issues } = useStore();
  const store = useStoreApi();
  const insets = useSafeAreaInsets();
  const [now] = useState(() => Date.now());

  const [tag, setTag] = useState<TagFilter>('all');
  const [status, setStatus] = useState<IssueStatus | 'all'>('all');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const { move, remove } = useProjectLifecycle();

  const project = projects.find((p) => p.id === id) ?? null;
  const list = useMemo(() => filterProjectIssues(issues, id, { tag, status }), [issues, id, tag, status]);

  // Arriving from search or the feed with an issue: scroll to it and flash it
  // once (web: ProjectDetail), then drop the param so it doesn't repeat.
  const listRef = useRef<FlatList<Issue>>(null);
  const [flashId, setFlashId] = useState<string | null>(null);
  const targetExists = !!target && issues.some((i) => i.id === target && i.projectId === id);
  const targetIndex = target ? list.findIndex((i) => i.id === target) : -1;
  // A filter hides it: show everything (adjusting state during render, as
  // React recommends, rather than in an effect).
  if (targetExists && targetIndex === -1 && (tag !== 'all' || status !== 'all')) {
    setTag('all');
    setStatus('all');
  }
  useEffect(() => {
    if (!target) return;
    if (!targetExists) {
      router.setParams({ issue: undefined });
      return;
    }
    const index = targetIndex;
    if (index === -1) return;
    // Give the header (composer, filters) a frame to lay out first.
    const t = setTimeout(() => {
      listRef.current?.scrollToIndex({ index, viewPosition: 0.3, animated: true });
      setFlashId(target);
      router.setParams({ issue: undefined });
    }, 150);
    return () => clearTimeout(t);
  }, [target, targetExists, targetIndex]);
  // Editing an issue in place: the keyboard covered the text box and its
  // buttons. The app draws behind the keyboard (edge-to-edge), so nothing
  // shrinks on its own: while the keyboard is up the list gets that much
  // extra room at the bottom (so even a short project can scroll), and the
  // edited row is scrolled to sit just above the keyboard.
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', (e) => setKeyboardHeight(e.endCoordinates.height));
    const hide = Keyboard.addListener('keyboardDidHide', () => setKeyboardHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  useEffect(() => {
    if (!editingId || keyboardHeight === 0) return;
    const index = list.findIndex((i) => i.id === editingId);
    // One frame for the extra bottom room to apply before scrolling into it.
    const t = setTimeout(() => {
      if (index !== -1) {
        listRef.current?.scrollToIndex({
          index,
          viewPosition: 1,
          viewOffset: -(keyboardHeight + BrandSpace[3]),
          animated: true,
        });
      }
      setEditingId(null);
    }, 60);
    return () => clearTimeout(t);
  }, [editingId, keyboardHeight, list]);

  useEffect(() => {
    if (!flashId) return;
    const t = setTimeout(() => setFlashId(null), 2000);
    return () => clearTimeout(t);
  }, [flashId]);

  if (!project) {
    return (
      <SafeAreaView style={[styles.screen, styles.missing]}>
        <Text style={styles.muted}>That project doesn’t exist, or was deleted.</Text>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.backBtn}>
          <Text style={styles.back}>‹ back to the board</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const noLinks = !project.repoUrl && !project.websiteUrl && !project.hostMachine;
  const hasDetails = project.links.length > 0 || project.notes !== null || project.description !== null;
  const resolvedFilter = status === 'done' || status === 'dismissed' ? status : null;

  function confirmBulkDelete(which: 'done' | 'dismissed') {
    const ids = list.map((i) => i.id);
    const noun = ids.length === 1 ? 'issue' : 'issues';
    Alert.alert(
      `Delete ${ids.length} ${which} ${noun}?`,
      'They move to Deleted issues. Purge in Settings removes them for good.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (bulkBusy) return;
            setBulkBusy(true);
            try {
              await Promise.all(ids.map((issueId) => store.deleteIssue(issueId)));
              ToastAndroid.show(`Deleted ${ids.length} ${noun}`, ToastAndroid.SHORT);
            } finally {
              setBulkBusy(false);
            }
          },
        },
      ],
    );
  }

  function confirmDelete() {
    if (!project) return;
    const target = project;
    confirmDeleteProjects([target], issues.filter((i) => i.projectId === target.id).length, () => {
      // Leave first: this screen would otherwise flash "doesn't exist".
      router.back();
      void remove([target]);
    });
  }

  const header = (
    <View style={styles.headerBlock}>
      <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={8} style={styles.backBtn}>
        <Text style={styles.back}>‹ back</Text>
      </Pressable>

      <View style={styles.head}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{monogram(project.name)}</Text>
        </View>
        <View style={styles.headText}>
          <Text style={styles.name}>{project.name}</Text>
          {project.description ? (
            <LinkText style={styles.description}>{project.description}</LinkText>
          ) : null}
          <View style={styles.linkline}>
            {project.repoUrl ? (
              <ExternalLink label="repo" url={project.repoUrl} />
            ) : null}
            {project.websiteUrl ? (
              <ExternalLink label="website" url={project.websiteUrl} />
            ) : null}
            {project.hostMachine ? <Text style={styles.hostChip}>⌂ {project.hostMachine}</Text> : null}
            {noLinks ? <Text style={styles.metaEmpty}>no links yet</Text> : null}
          </View>
        </View>
      </View>

      <View style={styles.detailsBar}>
        {hasDetails ? (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: showDetails }}
            onPress={() => setShowDetails((v) => !v)}
            hitSlop={6}
            style={styles.detailsToggle}>
            <Text style={styles.detailsLabel}>{showDetails ? '▾' : '▸'} More details</Text>
          </Pressable>
        ) : null}
        <View style={styles.spacer} />
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push({ pathname: '/edit/[id]', params: { id: project.id } })}
          hitSlop={6}
          style={styles.editMeta}>
          <Text style={styles.editMetaLabel}>edit meta</Text>
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Project actions"
          onPress={() => setShowActions(true)}
          hitSlop={6}
          style={styles.moreBtn}>
          <Text style={styles.moreLabel}>⋯</Text>
        </Pressable>
      </View>
      {hasDetails && showDetails ? <ProjectDetailsPanel project={project} /> : null}

      <LifecycleBanner project={project} onMove={(a) => void move([project], a)} />

      <View style={styles.filters}>
        <FilterRow label="tag" options={TAG_FILTERS} value={tag} onChange={setTag} />
        <FilterRow label="status" options={STATUS_FILTERS} value={status} onChange={setStatus} />
      </View>

      <IssueComposer projectId={project.id} />

      {resolvedFilter && list.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          disabled={bulkBusy}
          onPress={() => confirmBulkDelete(resolvedFilter)}
          style={styles.bulkBtn}>
          <Text style={styles.bulkLabel}>
            {resolvedFilter === 'done' ? `Delete all done (${list.length})` : `Delete all dismissed (${list.length})`}
          </Text>
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <FlatList
        ref={listRef}
        data={list}
        extraData={flashId}
        // Rows vary in height, so a far jump can miss: get close, then retry.
        onScrollToIndexFailed={(info) => {
          listRef.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: false });
          setTimeout(
            () => listRef.current?.scrollToIndex({ index: info.index, viewPosition: 0.3, animated: true }),
            120,
          );
        }}
        keyExtractor={(i) => i.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + BrandSpace[6] + keyboardHeight }]}
        ListHeaderComponent={header}
        renderItem={({ item }) => (
          <View style={[styles.gutter, item.id === flashId && styles.flash]}>
            <View style={styles.gutterInner}>
              <IssueListRow issue={item} now={now} onEditStart={() => setEditingId(item.id)} />
            </View>
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {issues.some((i) => i.projectId === id)
              ? 'No issues match this filter.'
              : 'No issues here yet. Add the first one above.'}
          </Text>
        }
      />
      {showActions ? (
        <ProjectActionsSheet
          project={project}
          onClose={() => setShowActions(false)}
          onMove={(a) => void move([project], a)}
          onDelete={confirmDelete}
        />
      ) : null}
    </SafeAreaView>
  );
}

function ExternalLink({ label, url }: { label: string; url: string }) {
  return (
    <Text
      accessibilityRole="link"
      accessibilityHint={url}
      onPress={() => void Linking.openURL(url)}
      style={styles.link}>
      {label} ↗
    </Text>
  );
}

function FilterRow<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.filterRow}>
      <Text style={styles.filterLabel}>{label}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {options.map((opt) => {
          const active = opt.value === value;
          return (
            <Pressable
              key={opt.value}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => onChange(opt.value)}
              style={[styles.chip, active && styles.chipActive]}>
              <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>{opt.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Brand.vault900 },
  missing: { alignItems: 'center', justifyContent: 'center', gap: BrandSpace[3], padding: BrandSpace[4] },
  content: { paddingHorizontal: BrandSpace[4] },
  headerBlock: { gap: BrandSpace[4], paddingTop: BrandSpace[3], paddingBottom: BrandSpace[2] },
  backBtn: { alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' },
  back: { fontFamily: BrandFont.mono, fontSize: 13, color: Brand.ink500 },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: BrandSpace[4],
    paddingBottom: BrandSpace[4],
    borderBottomWidth: 1,
    borderBottomColor: Brand.rule,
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
  avatarText: { fontFamily: BrandFont.mono, fontWeight: '500', fontSize: 22, color: Brand.ink100 },
  headText: { flex: 1, gap: BrandSpace[1] },
  name: {
    fontFamily: BrandFont.display,
    fontWeight: '600',
    fontSize: 24,
    letterSpacing: -0.24,
    color: Brand.ink100,
  },
  description: { fontFamily: BrandFont.body, fontSize: 14, lineHeight: 20, color: Brand.ink300 },
  linkline: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: BrandSpace[3], marginTop: BrandSpace[1] },
  link: { fontFamily: BrandFont.mono, fontSize: 13, color: Brand.ink300, textDecorationLine: 'underline' },
  hostChip: { fontFamily: BrandFont.mono, fontSize: 13, color: Brand.ink500 },
  metaEmpty: { fontFamily: BrandFont.mono, fontSize: 13, color: Brand.ink500 },
  detailsBar: { flexDirection: 'row', alignItems: 'center', gap: BrandSpace[2], marginTop: -BrandSpace[2] },
  spacer: { flex: 1 },
  moreBtn: {
    minWidth: 40,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: BrandRadius.sm,
  },
  moreLabel: { fontSize: 16, lineHeight: 18, color: Brand.ink300 },
  detailsToggle: { minHeight: 36, justifyContent: 'center' },
  detailsLabel: { fontFamily: BrandFont.mono, fontSize: 13, color: Brand.ink300 },
  editMeta: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: BrandRadius.sm,
  },
  editMetaLabel: { fontFamily: BrandFont.mono, fontSize: 12, color: Brand.ink300 },
  filters: { gap: BrandSpace[2] },
  filterRow: { flexDirection: 'row', alignItems: 'center', gap: BrandSpace[3] },
  filterLabel: {
    width: 52,
    fontFamily: BrandFont.mono,
    fontSize: 11,
    letterSpacing: 11 * 0.14,
    textTransform: 'uppercase',
    color: Brand.ink500,
  },
  chips: { gap: BrandSpace[1], paddingRight: BrandSpace[4] },
  chip: { minHeight: 36, justifyContent: 'center', paddingHorizontal: 10, borderRadius: BrandRadius.sm },
  chipActive: { backgroundColor: Brand.vault700 },
  chipLabel: { fontFamily: BrandFont.mono, fontSize: 13, color: Brand.ink500 },
  chipLabelActive: { color: Brand.ink100 },
  bulkBtn: { alignSelf: 'flex-end', minHeight: 36, justifyContent: 'center', paddingHorizontal: BrandSpace[2] },
  bulkLabel: {
    fontFamily: BrandFont.mono,
    fontSize: 11,
    letterSpacing: 11 * 0.14,
    textTransform: 'uppercase',
    color: Brand.ink500,
  },
  gutter: { marginLeft: GUTTER_OFFSET, borderLeftWidth: 1, borderLeftColor: Brand.rule },
  flash: { backgroundColor: Brand.vault600 },
  gutterInner: { marginLeft: -GUTTER_OFFSET - 1 },
  empty: { fontFamily: BrandFont.body, fontSize: 14, color: Brand.ink300, paddingVertical: BrandSpace[4] },
  muted: { fontFamily: BrandFont.body, fontSize: 15, color: Brand.ink300, textAlign: 'center' },
});
