import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MAX_NOTES_LENGTH, type Project } from '@core/domain';

import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';
import { useStore, useStoreApi } from '@/data/store-provider';

interface LinkRow {
  label: string;
  url: string;
}

/** Edit a project's name, category, links and maintenance notes (web: ProjectMetaEditor). */
export default function EditProjectScreen() {
  const { id = '' } = useLocalSearchParams<{ id: string }>();
  const { projects } = useStore();
  const project = projects.find((p) => p.id === id) ?? null;

  if (!project) {
    return (
      <SafeAreaView style={styles.missing}>
        <Text style={styles.muted}>That project doesn’t exist, or was deleted.</Text>
        <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.ghost}>
          <Text style={styles.ghostLabel}>‹ back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }
  // Keyed so a different project starts from fresh form state.
  return <EditForm key={project.id} project={project} />;
}

function EditForm({ project }: { project: Project }) {
  const { categories } = useStore();
  const store = useStoreApi();

  const [name, setName] = useState(project.name);
  const [description, setDescription] = useState(project.description ?? '');
  const [categoryId, setCategoryId] = useState(project.categoryId ?? '');
  const [repoUrl, setRepoUrl] = useState(project.repoUrl ?? '');
  const [websiteUrl, setWebsiteUrl] = useState(project.websiteUrl ?? '');
  const [hostMachine, setHostMachine] = useState(project.hostMachine ?? '');
  const [links, setLinks] = useState<LinkRow[]>(project.links.map((l) => ({ label: l.label, url: l.url })));
  const [notes, setNotes] = useState(project.notes ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const notesLength = notes.trim().length;
  const notesOver = notesLength > MAX_NOTES_LENGTH;
  const canSave = name.trim().length > 0 && !busy && !notesOver;

  const setLink = (i: number, next: Partial<LinkRow>) =>
    setLinks((rows) => rows.map((r, j) => (j === i ? { ...r, ...next } : r)));

  async function save() {
    if (!canSave) return;
    setBusy(true);
    setError(null);
    try {
      await store.updateProject(project.id, {
        name: name.trim(),
        description: description.trim() || null,
        categoryId: categoryId || null,
        repoUrl: repoUrl.trim() || null,
        websiteUrl: websiteUrl.trim() || null,
        hostMachine: hostMachine.trim() || null,
        links: links.map((l) => ({ label: l.label.trim(), url: l.url.trim() })).filter((l) => l.label || l.url),
        notes: notes.trim() || null,
      });
      router.back();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save.");
      setBusy(false);
    }
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <KeyboardAvoidingView behavior="height" style={styles.flex}>
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Edit {project.name}</Text>

          <Field label="name">
            <Input value={name} onChangeText={setName} />
          </Field>
          <Field label="one-line description">
            <Input
              value={description}
              onChangeText={setDescription}
              maxLength={280}
              placeholder="what it's for, in a sentence"
            />
          </Field>
          <Field label="category">
            <View style={styles.chips}>
              <Chip label="Uncategorised" active={categoryId === ''} onPress={() => setCategoryId('')} />
              {categories.map((c) => (
                <Chip
                  key={c.id}
                  label={c.name}
                  colour={c.colour}
                  active={categoryId === c.id}
                  onPress={() => setCategoryId(c.id)}
                />
              ))}
            </View>
          </Field>
          <Field label="repository url">
            <Input value={repoUrl} onChangeText={setRepoUrl} placeholder="https://github.com/…" url />
          </Field>
          <Field label="website url">
            <Input value={websiteUrl} onChangeText={setWebsiteUrl} placeholder="https://…" url />
          </Field>
          <Field label="host machine">
            <Input value={hostMachine} onChangeText={setHostMachine} placeholder="e.g. macbook-pro" />
          </Field>

          <Field label="more links">
            {links.length === 0 ? (
              <Text style={styles.hint}>
                Firebase console, deploy board, a runbook — anything worth keeping one tap away.
              </Text>
            ) : null}
            {links.map((row, i) => (
              <View key={i} style={styles.linkRow}>
                <Input
                  value={row.label}
                  onChangeText={(label) => setLink(i, { label })}
                  placeholder="label"
                  accessibilityLabel={`Link ${i + 1} label`}
                  flex
                />
                <Input
                  value={row.url}
                  onChangeText={(url) => setLink(i, { url })}
                  placeholder="https://…"
                  accessibilityLabel={`Link ${i + 1} URL`}
                  url
                  flex={1.6}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Remove link ${i + 1}`}
                  onPress={() => setLinks((rows) => rows.filter((_, j) => j !== i))}
                  style={styles.removeLink}>
                  <Text style={styles.removeGlyph}>×</Text>
                </Pressable>
              </View>
            ))}
            <Pressable
              accessibilityRole="button"
              onPress={() => setLinks((rows) => [...rows, { label: '', url: '' }])}
              style={styles.addLink}>
              <Text style={styles.addLinkLabel}>+ add link</Text>
            </Pressable>
          </Field>

          <Field label="maintenance notes — Markdown">
            <TextInput
              style={styles.notes}
              value={notes}
              onChangeText={setNotes}
              multiline
              textAlignVertical="top"
              placeholder={'## Deploy\n- run `npm run deploy`\n- console: https://…'}
              placeholderTextColor={Brand.ink500}
              accessibilityLabel="Maintenance notes"
              selectionColor={Brand.brass}
            />
            {notesLength > 0 ? (
              <Text style={[styles.counter, notesOver && styles.counterOver]} accessibilityLiveRegion="polite">
                {notesLength.toLocaleString()} / {MAX_NOTES_LENGTH.toLocaleString()} characters
                {notesOver ? ' — too long to save, trim the excess' : ''}
              </Text>
            ) : null}
          </Field>

          {error ? <Text style={styles.error}>{error}</Text> : null}
        </ScrollView>

        <View style={styles.footer}>
          <Pressable accessibilityRole="button" onPress={() => router.back()} style={styles.ghost}>
            <Text style={styles.ghostLabel}>Cancel</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSave }}
            disabled={!canSave}
            onPress={save}
            style={({ pressed }) => [styles.save, pressed && styles.savePressed, !canSave && styles.saveDisabled]}>
            <Text style={[styles.saveLabel, !canSave && styles.saveLabelDisabled]}>{busy ? 'Saving…' : 'Save'}</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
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
  value,
  onChangeText,
  placeholder,
  maxLength,
  accessibilityLabel,
  url,
  flex,
}: {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  maxLength?: number;
  accessibilityLabel?: string;
  url?: boolean;
  flex?: boolean | number;
}) {
  return (
    <TextInput
      style={[styles.input, flex !== undefined && { flex: flex === true ? 1 : flex || undefined }]}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={Brand.ink500}
      {...(maxLength !== undefined ? { maxLength } : {})}
      {...(accessibilityLabel ? { accessibilityLabel } : {})}
      keyboardType={url ? 'url' : 'default'}
      autoCapitalize={url ? 'none' : 'sentences'}
      autoCorrect={!url}
      selectionColor={Brand.brass}
    />
  );
}

function Chip({ label, colour, active, onPress }: { label: string; colour?: string; active: boolean; onPress: () => void }) {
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

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Brand.vault800 },
  flex: { flex: 1 },
  missing: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: BrandSpace[3],
    backgroundColor: Brand.vault800,
  },
  muted: { fontFamily: BrandFont.body, fontSize: 15, color: Brand.ink300 },
  content: { gap: BrandSpace[4], padding: BrandSpace[4] },
  title: { fontFamily: BrandFont.display, fontWeight: '600', fontSize: 22, color: Brand.ink100 },
  field: { gap: BrandSpace[2] },
  label: {
    fontFamily: BrandFont.mono,
    fontSize: 11,
    letterSpacing: 11 * 0.14,
    textTransform: 'uppercase',
    color: Brand.ink500,
  },
  hint: { fontFamily: BrandFont.body, fontSize: 13, lineHeight: 19, color: Brand.ink500 },
  input: {
    minHeight: 46,
    paddingHorizontal: BrandSpace[3],
    fontFamily: BrandFont.body,
    fontSize: 15,
    color: Brand.ink100,
    backgroundColor: Brand.vault700,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: BrandRadius.sm,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: BrandSpace[2] },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: BrandSpace[2],
    minHeight: 38,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: 999,
  },
  chipActive: { backgroundColor: Brand.vault700, borderColor: Brand.ink500 },
  chipSwatch: { width: 10, height: 10, borderRadius: 5 },
  chipLabel: { fontFamily: BrandFont.body, fontSize: 14, color: Brand.ink300 },
  chipLabelActive: { color: Brand.ink100 },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: BrandSpace[2] },
  removeLink: {
    width: 36,
    height: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: BrandRadius.sm,
  },
  removeGlyph: { fontSize: 18, color: Brand.ink500 },
  addLink: {
    alignSelf: 'flex-start',
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Brand.rule,
    borderRadius: BrandRadius.sm,
  },
  addLinkLabel: { fontFamily: BrandFont.mono, fontSize: 12, color: Brand.ink300 },
  notes: {
    minHeight: 220,
    padding: BrandSpace[3],
    fontFamily: BrandFont.mono,
    fontSize: 13,
    lineHeight: 20,
    color: Brand.ink100,
    backgroundColor: Brand.vault700,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: BrandRadius.sm,
  },
  counter: { alignSelf: 'flex-end', fontFamily: BrandFont.mono, fontSize: 12, color: Brand.ink500 },
  counterOver: { fontWeight: '600', color: Brand.danger },
  error: { fontFamily: BrandFont.body, fontSize: 14, color: Brand.danger },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: BrandSpace[3],
    paddingHorizontal: BrandSpace[4],
    paddingVertical: BrandSpace[3],
    borderTopWidth: 1,
    borderTopColor: Brand.rule,
  },
  ghost: { minHeight: 48, justifyContent: 'center', paddingHorizontal: BrandSpace[4] },
  ghostLabel: { fontFamily: BrandFont.body, fontSize: 15, color: Brand.ink300 },
  save: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: BrandSpace[6],
    backgroundColor: Brand.brass,
    borderRadius: BrandRadius.sm,
  },
  savePressed: { backgroundColor: Brand.brassDim },
  saveDisabled: { backgroundColor: Brand.vault600 },
  saveLabel: { fontFamily: BrandFont.body, fontWeight: '600', fontSize: 15, color: Brand.vault900 },
  saveLabelDisabled: { color: Brand.ink500 },
});
