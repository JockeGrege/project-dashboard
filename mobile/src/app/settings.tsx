import { router } from 'expo-router';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, ToastAndroid, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { PROJECT_SORTS, VIEW_MODES, type ProjectSort, type ViewMode } from '@core/domain';
import { purgeCounts } from '@core/selectors/purge-copy';
import { relativeTime } from '@core/selectors/relative-time';

import { CategoryManager } from '@/components/category-manager';
import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';
import { useStore, useStoreApi } from '@/data/store-provider';

const SORT_LABELS: Record<ProjectSort, string> = { name: 'name', added: 'date added', activity: 'last activity' };
const VIEW_LABELS: Record<ViewMode, string> = { flat: 'flat', category: 'category' };

const parseCardsPerPage = (raw: string): number | null => {
  const n = Math.floor(Number(raw));
  return raw.trim() !== '' && Number.isFinite(n) && n >= 1 && n <= 64 ? n : null;
};

/** Native counterpart of the web's Settings screen. Settings are shared by both apps. */
export default function SettingsScreen() {
  const { settings, deletedIssueCount, deletedProjectCount } = useStore();
  const store = useStoreApi();
  const insets = useSafeAreaInsets();
  const [now] = useState(() => Date.now());

  // Free text, as on the web: a fully controlled number field snaps back on
  // every keystroke, which made a single digit impossible to delete on mobile.
  // Valid values commit straight away; reconcile from the store only while blurred.
  const [cppText, setCppText] = useState(String(settings.cardsPerPage));
  const cppFocused = useRef(false);
  useEffect(() => {
    if (!cppFocused.current) setCppText(String(settings.cardsPerPage));
  }, [settings.cardsPerPage]);

  const onCppChange = (raw: string) => {
    setCppText(raw);
    const n = parseCardsPerPage(raw);
    if (n !== null && n !== settings.cardsPerPage) void store.updateSettings({ cardsPerPage: n });
  };

  const confirmPurge = () => {
    Alert.alert(
      `Permanently remove ${purgeCounts(deletedProjectCount, deletedIssueCount)}?`,
      "Undo won't bring them back after this. This can't be undone.",
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Purge',
          style: 'destructive',
          onPress: async () => {
            const removed = await store.purgeDeleted();
            ToastAndroid.show(`Purged ${purgeCounts(removed.projects, removed.issues)}`, ToastAndroid.SHORT);
          },
        },
      ],
    );
  };

  return (
    <SafeAreaView edges={['top']} style={styles.screen}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + BrandSpace[6] }]}>
        <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={8} style={styles.backBtn}>
          <Text style={styles.back}>‹ back</Text>
        </Pressable>
        <Text style={styles.title}>Settings</Text>

        <Section heading="Dashboard">
          <Field label="cards per page" hint="Web dashboard, flat view only. The Android board scrolls.">
            <TextInput
              style={styles.number}
              value={cppText}
              onChangeText={onCppChange}
              onFocus={() => {
                cppFocused.current = true;
              }}
              onBlur={() => {
                cppFocused.current = false;
                setCppText(String(parseCardsPerPage(cppText) ?? settings.cardsPerPage));
              }}
              keyboardType="number-pad"
              maxLength={2}
              accessibilityLabel="Cards per page"
              selectionColor={Brand.brass}
            />
          </Field>
          <Field label="default view">
            <Segments
              options={VIEW_MODES}
              labels={VIEW_LABELS}
              value={settings.viewMode}
              onChange={(viewMode) => void store.updateSettings({ viewMode })}
            />
          </Field>
          <Field label="default sort">
            <Segments
              options={PROJECT_SORTS}
              labels={SORT_LABELS}
              value={settings.sortOrder}
              onChange={(sortOrder) => void store.updateSettings({ sortOrder })}
            />
          </Field>
        </Section>

        <Section heading="Categories">
          <Text style={styles.hint}>
            Use the arrows to reorder. Deleting a category keeps its projects and moves them to Uncategorised.
          </Text>
          <CategoryManager />
        </Section>

        <Section heading="Maintenance">
          <View style={styles.purgeRow}>
            <Text style={styles.body}>
              Deleted projects: <Text style={styles.strong}>{deletedProjectCount}</Text> · issues:{' '}
              <Text style={styles.strong}>{deletedIssueCount}</Text>
            </Text>
            {deletedIssueCount + deletedProjectCount > 0 ? (
              <Pressable accessibilityRole="button" onPress={confirmPurge} style={styles.purgeBtn}>
                <Text style={styles.purgeLabel}>Purge</Text>
              </Pressable>
            ) : null}
          </View>
          <Text style={styles.hint}>
            {settings.lastPurgeAt
              ? `Last purged ${relativeTime(settings.lastPurgeAt, now)} ago.`
              : 'Never purged. Deleted projects and issues stay as hidden tombstones until you clear them here.'}
          </Text>
        </Section>
      </ScrollView>
    </SafeAreaView>
  );
}

function Section({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.heading}>{heading}</Text>
      {children}
    </View>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      {children}
    </View>
  );
}

function Segments<T extends string>({
  options,
  labels,
  value,
  onChange,
}: {
  options: readonly T[];
  labels: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.segs} accessibilityRole="radiogroup">
      {options.map((opt) => {
        const active = opt === value;
        return (
          <Pressable
            key={opt}
            accessibilityRole="radio"
            accessibilityState={{ checked: active }}
            onPress={() => onChange(opt)}
            style={[styles.seg, active && styles.segActive]}>
            <Text style={[styles.segLabel, active && styles.segLabelActive]}>{labels[opt]}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Brand.vault900 },
  content: { gap: BrandSpace[5], paddingHorizontal: BrandSpace[4], paddingTop: BrandSpace[3] },
  backBtn: { alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' },
  back: { fontFamily: BrandFont.mono, fontSize: 13, color: Brand.ink500 },
  title: { fontFamily: BrandFont.display, fontWeight: '600', fontSize: 24, color: Brand.ink100 },
  section: {
    gap: BrandSpace[3],
    paddingTop: BrandSpace[4],
    borderTopWidth: 1,
    borderTopColor: Brand.rule,
  },
  heading: {
    fontFamily: BrandFont.mono,
    fontSize: 11,
    letterSpacing: 11 * 0.14,
    textTransform: 'uppercase',
    color: Brand.ink500,
  },
  field: { gap: BrandSpace[2] },
  label: { fontFamily: BrandFont.body, fontWeight: '600', fontSize: 15, color: Brand.ink100 },
  hint: { fontFamily: BrandFont.body, fontSize: 13, lineHeight: 19, color: Brand.ink500 },
  body: { fontFamily: BrandFont.body, fontSize: 15, color: Brand.ink300 },
  strong: { fontWeight: '600', color: Brand.ink100 },
  number: {
    width: 72,
    minHeight: 44,
    paddingHorizontal: BrandSpace[3],
    fontFamily: BrandFont.mono,
    fontSize: 15,
    color: Brand.ink100,
    backgroundColor: Brand.vault700,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: BrandRadius.sm,
  },
  segs: {
    flexDirection: 'row',
    alignSelf: 'flex-start',
    padding: 3,
    gap: 2,
    backgroundColor: Brand.vault800,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: BrandRadius.sm,
  },
  seg: { minHeight: 38, justifyContent: 'center', paddingHorizontal: BrandSpace[3], borderRadius: 3 },
  segActive: { backgroundColor: Brand.vault600 },
  segLabel: { fontFamily: BrandFont.mono, fontSize: 13, color: Brand.ink500 },
  segLabelActive: { color: Brand.ink100 },
  purgeRow: { flexDirection: 'row', alignItems: 'center', gap: BrandSpace[4] },
  purgeBtn: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: BrandSpace[4],
    borderWidth: 1,
    borderColor: Brand.danger,
    borderRadius: BrandRadius.sm,
  },
  purgeLabel: { fontFamily: BrandFont.body, fontWeight: '600', fontSize: 14, color: Brand.danger },
});
