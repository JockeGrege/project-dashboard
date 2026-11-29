import { router } from 'expo-router';
import { useMemo, useState, type ComponentProps, type ReactNode } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CATEGORY_COLOURS, DEFAULT_CATEGORY_COLOUR, type Category, type Tag } from '@core/domain';

import { TagPicker } from '@/components/tag-picker';
import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';
import { useStore, useStoreApi } from '@/data/store-provider';

const STEPS = ['Name the project', 'Which category?', 'Where does it live?', 'First idea?'] as const;

interface Draft {
  name: string;
  description: string;
  categoryId: string | null;
  repoUrl: string;
  websiteUrl: string;
  hostMachine: string;
  firstIssue: string;
  firstTag: Tag | null;
}

const EMPTY: Draft = {
  name: '',
  description: '',
  categoryId: null,
  repoUrl: '',
  websiteUrl: '',
  hostMachine: '',
  firstIssue: '',
  firstTag: null,
};

/** The guided four-step new-project flow — native counterpart of the web's NewProjectWizard. */
export default function NewProjectScreen() {
  const { categories } = useStore();
  const store = useStoreApi();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const patch = (next: Partial<Draft>) => setDraft((d) => ({ ...d, ...next }));
  const canContinue = step === 0 ? draft.name.trim().length > 0 : true;
  const isLast = step === STEPS.length - 1;

  async function create() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const id = await store.createProject({
        name: draft.name.trim(),
        description: draft.description.trim() || null,
        categoryId: draft.categoryId,
        repoUrl: draft.repoUrl.trim() || null,
        websiteUrl: draft.websiteUrl.trim() || null,
        hostMachine: draft.hostMachine.trim() || null,
        ...(draft.firstIssue.trim() ? { firstIssue: { text: draft.firstIssue.trim(), tag: draft.firstTag } } : {}),
      });
      // Replace the wizard, so Back from the new project returns to the board.
      router.replace({ pathname: '/project/[id]', params: { id } });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't create that.");
      setBusy(false);
    }
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <KeyboardAvoidingView behavior="height" style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Pressable accessibilityRole="button" onPress={() => router.back()} hitSlop={8} style={styles.backBtn}>
            <Text style={styles.back}>‹ back</Text>
          </Pressable>

          <View style={styles.progress} accessibilityLabel={`Step ${step + 1} of ${STEPS.length}`}>
            {STEPS.map((_, i) => (
              <View key={i} style={[styles.pip, i <= step && styles.pipFilled]} />
            ))}
            <Text style={styles.stepCount}>
              step {step + 1} of {STEPS.length}
            </Text>
          </View>

          <Text style={styles.title}>{STEPS[step]}</Text>

          {step === 0 ? (
            <>
              <Field label="project name">
                <Input
                  value={draft.name}
                  onChangeText={(name) => patch({ name })}
                  autoFocus
                  onSubmitEditing={() => canContinue && setStep(1)}
                />
              </Field>
              <Field label="one-line description — optional">
                <Input
                  value={draft.description}
                  onChangeText={(description) => patch({ description })}
                  placeholder="what it's for, in a sentence"
                  maxLength={280}
                />
              </Field>
            </>
          ) : null}

          {step === 1 ? (
            <CategoryStep
              categories={categories}
              selected={draft.categoryId}
              onSelect={(categoryId) => patch({ categoryId })}
              onCreate={async (name, colour) => {
                const cid = await store.createCategory({ name, colour });
                patch({ categoryId: cid });
              }}
            />
          ) : null}

          {step === 2 ? (
            <>
              <Field label="repository url — optional">
                <Input
                  value={draft.repoUrl}
                  onChangeText={(repoUrl) => patch({ repoUrl })}
                  placeholder="https://github.com/…"
                  keyboardType="url"
                />
              </Field>
              <Field label="website url — optional">
                <Input
                  value={draft.websiteUrl}
                  onChangeText={(websiteUrl) => patch({ websiteUrl })}
                  placeholder="https://…"
                  keyboardType="url"
                />
              </Field>
              <Field label="host machine — optional">
                <Input
                  value={draft.hostMachine}
                  onChangeText={(hostMachine) => patch({ hostMachine })}
                  placeholder="e.g. macbook-pro"
                />
              </Field>
            </>
          ) : null}

          {step === 3 ? (
            <>
              <Field label="first idea — optional">
                <Input value={draft.firstIssue} onChangeText={(firstIssue) => patch({ firstIssue })} autoFocus />
              </Field>
              {draft.firstIssue.trim() ? (
                <Field label="tag — optional">
                  <TagPicker value={draft.firstTag} onChange={(firstTag) => patch({ firstTag })} />
                </Field>
              ) : null}
            </>
          ) : null}

          {error ? <Text style={styles.error}>{error}</Text> : null}
        </ScrollView>

        <View style={styles.footer}>
          {step > 0 ? (
            <Pressable accessibilityRole="button" onPress={() => setStep((s) => s - 1)} style={styles.ghost}>
              <Text style={styles.ghostLabel}>‹ back</Text>
            </Pressable>
          ) : (
            <View />
          )}
          {isLast ? (
            <Primary label={busy ? 'Creating…' : 'Create project'} disabled={busy} onPress={create} />
          ) : (
            <Primary label="continue ›" disabled={!canContinue} onPress={() => setStep((s) => s + 1)} />
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function CategoryStep({
  categories,
  selected,
  onSelect,
  onCreate,
}: {
  categories: readonly Category[];
  selected: string | null;
  onSelect: (categoryId: string | null) => void;
  onCreate: (name: string, colour: string) => Promise<void>;
}) {
  const [newName, setNewName] = useState('');
  const [colour, setColour] = useState(DEFAULT_CATEGORY_COLOUR);
  const [creating, setCreating] = useState(false);
  const usedColours = useMemo(() => new Set(categories.map((c) => c.colour.toLowerCase())), [categories]);

  async function create() {
    if (!newName.trim() || creating) return;
    setCreating(true);
    try {
      await onCreate(newName.trim(), colour);
      setNewName('');
    } finally {
      setCreating(false);
    }
  }

  return (
    <View style={styles.categoryStep}>
      <View style={styles.chips}>
        <Chip label="Uncategorised" active={selected === null} onPress={() => onSelect(null)} />
        {categories.map((c) => (
          <Chip key={c.id} label={c.name} colour={c.colour} active={selected === c.id} onPress={() => onSelect(c.id)} />
        ))}
      </View>

      <Field label="new category">
        <View style={styles.newRow}>
          <Input value={newName} onChangeText={setNewName} placeholder="e.g. work" onSubmitEditing={create} flex />
          <Pressable
            accessibilityRole="button"
            disabled={!newName.trim() || creating}
            onPress={create}
            style={styles.ghost}>
            <Text style={[styles.ghostLabel, (!newName.trim() || creating) && styles.dim]}>create</Text>
          </Pressable>
        </View>
        <View style={styles.swatches}>
          {CATEGORY_COLOURS.map((c) => (
            <Pressable
              key={c.id}
              accessibilityRole="radio"
              accessibilityLabel={`${c.label}${usedColours.has(c.hex.toLowerCase()) ? ', already used' : ''}`}
              accessibilityState={{ checked: colour === c.hex }}
              onPress={() => setColour(c.hex)}
              style={[
                styles.swatch,
                { backgroundColor: c.hex },
                colour === c.hex && styles.swatchActive,
                usedColours.has(c.hex.toLowerCase()) && styles.swatchUsed,
              ]}
            />
          ))}
        </View>
      </Field>
    </View>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
}

function Input({
  flex,
  ...props
}: ComponentProps<typeof TextInput> & { flex?: boolean }) {
  return (
    <TextInput
      placeholderTextColor={Brand.ink500}
      selectionColor={Brand.brass}
      autoCapitalize={props.keyboardType === 'url' ? 'none' : 'sentences'}
      {...props}
      style={[styles.input, flex && styles.flex]}
    />
  );
}

function Chip({
  label,
  colour,
  active,
  onPress,
}: {
  label: string;
  colour?: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: active }}
      onPress={onPress}
      style={[styles.chip, active && styles.chipActive]}>
      {colour ? <View style={[styles.chipSwatch, { backgroundColor: colour }]} /> : null}
      <Text style={[styles.chipLabel, active && styles.chipLabelActive]}>{label}</Text>
    </Pressable>
  );
}

function Primary({ label, disabled, onPress }: { label: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.primary, pressed && styles.primaryPressed, disabled && styles.primaryDisabled]}>
      <Text style={[styles.primaryLabel, disabled && styles.dim]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Brand.vault900 },
  flex: { flex: 1 },
  content: { gap: BrandSpace[4], padding: BrandSpace[4] },
  backBtn: { alignSelf: 'flex-start', minHeight: 32, justifyContent: 'center' },
  back: { fontFamily: BrandFont.mono, fontSize: 13, color: Brand.ink500 },
  progress: { flexDirection: 'row', alignItems: 'center', gap: BrandSpace[2] },
  pip: { width: 10, height: 10, borderWidth: 1, borderColor: Brand.rule },
  pipFilled: { backgroundColor: Brand.brass, borderColor: Brand.brass },
  stepCount: {
    marginLeft: BrandSpace[2],
    fontFamily: BrandFont.mono,
    fontSize: 11,
    letterSpacing: 11 * 0.14,
    textTransform: 'uppercase',
    color: Brand.ink500,
  },
  title: { fontFamily: BrandFont.display, fontWeight: '600', fontSize: 30, lineHeight: 36, color: Brand.ink100 },
  field: { gap: BrandSpace[2] },
  label: {
    fontFamily: BrandFont.mono,
    fontSize: 11,
    letterSpacing: 11 * 0.14,
    textTransform: 'uppercase',
    color: Brand.ink500,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: BrandSpace[3],
    fontFamily: BrandFont.body,
    fontSize: 16,
    color: Brand.ink100,
    backgroundColor: Brand.vault700,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: BrandRadius.sm,
  },
  categoryStep: { gap: BrandSpace[5] },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: BrandSpace[2] },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: BrandSpace[2],
    minHeight: 40,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: 999,
  },
  chipActive: { backgroundColor: Brand.vault700, borderColor: Brand.ink500 },
  chipSwatch: { width: 10, height: 10, borderRadius: 5 },
  chipLabel: { fontFamily: BrandFont.body, fontSize: 14, color: Brand.ink300 },
  chipLabelActive: { color: Brand.ink100 },
  newRow: { flexDirection: 'row', alignItems: 'center', gap: BrandSpace[2] },
  swatches: { flexDirection: 'row', flexWrap: 'wrap', gap: BrandSpace[3] },
  swatch: { width: 32, height: 32, borderRadius: BrandRadius.sm, borderWidth: 2, borderColor: 'transparent' },
  swatchActive: { borderColor: Brand.ink100 },
  swatchUsed: { opacity: 0.45 },
  error: { fontFamily: BrandFont.body, fontSize: 14, color: Brand.danger },
  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: BrandSpace[4],
    paddingVertical: BrandSpace[3],
    borderTopWidth: 1,
    borderTopColor: Brand.rule,
  },
  ghost: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: BrandRadius.sm,
  },
  ghostLabel: { fontFamily: BrandFont.body, fontSize: 14, color: Brand.ink300 },
  dim: { color: Brand.ink500 },
  primary: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: BrandSpace[5],
    backgroundColor: Brand.brass,
    borderRadius: BrandRadius.sm,
  },
  primaryPressed: { backgroundColor: Brand.brassDim },
  primaryDisabled: { backgroundColor: Brand.vault600 },
  primaryLabel: { fontFamily: BrandFont.body, fontWeight: '600', fontSize: 15, color: Brand.vault900 },
});
