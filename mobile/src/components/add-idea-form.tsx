import { useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  ToastAndroid,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Tag } from '@core/domain';
import { monogram } from '@core/selectors/monogram';
import { projectsByRecentUse } from '@core/selectors/recent-projects';

import { AttachButtons } from '@/components/attach-buttons';
import { AttachmentStrip } from '@/components/attachment-strip';
import { TagPicker } from '@/components/tag-picker';
import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';
import { useStore, useStoreApi } from '@/data/store-provider';
import type { LocalImage } from '@/media/upload-image';
import { useAttachments } from '@/media/use-attachments';

/**
 * "Add an idea" — native counterpart of the web's QuickAdd overlay: text, a
 * project, an optional tag. Adding without a tag is a first-class outcome.
 * Shared by the Add screen (floating Add) and the share screen ("Share to
 * Hypomone"), which passes the shared images in as `initialImages`.
 * `onDone` runs after a successful add or on Cancel.
 */
export function AddIdeaForm({
  initialImages,
  onDone,
}: {
  initialImages?: readonly LocalImage[];
  onDone: () => void;
}) {
  const { projects, issues } = useStore();
  const store = useStoreApi();
  const att = useAttachments();

  // Start uploading shared images once, on mount.
  const seeded = useRef(false);
  useEffect(() => {
    if (seeded.current || !initialImages?.length) return;
    seeded.current = true;
    att.addImages([...initialImages]);
  }, [initialImages, att]);

  const [text, setText] = useState('');
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [tag, setTag] = useState<Tag | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const filingRef = useRef(false);

  const sorted = useMemo(() => projectsByRecentUse(projects, issues), [projects, issues]);
  const matches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (q ? sorted.filter((p) => p.name.toLowerCase().includes(q)) : sorted).slice(0, 6);
  }, [sorted, query]);

  const picked = pickedId ? (projects.find((p) => p.id === pickedId) ?? null) : null;
  const canSubmit =
    text.trim().length > 0 && picked !== null && !busy && !att.isUploading && !att.hasError;

  async function submit() {
    if (!canSubmit || !picked || filingRef.current) return;
    filingRef.current = true;
    setBusy(true);
    setError(null);
    try {
      await store.createIssue({ projectId: picked.id, text: text.trim(), tag, attachments: att.urls });
      att.reset();
      ToastAndroid.show(`Added to ${picked.name}`, ToastAndroid.SHORT);
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't file that.");
      filingRef.current = false;
      setBusy(false);
    }
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={styles.screen}>
      <KeyboardAvoidingView behavior="height" style={styles.flex}>
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Add an idea</Text>

          <TextInput
            style={styles.text}
            value={text}
            onChangeText={setText}
            placeholder="What's the improvement?"
            placeholderTextColor={Brand.ink500}
            multiline
            autoFocus
            textAlignVertical="top"
            accessibilityLabel="Issue text"
            selectionColor={Brand.brass}
          />
          <AttachmentStrip items={att.items} onRetry={att.retry} onRemove={att.remove} />
          <AttachButtons att={att} />

          <View style={styles.projectField}>
            <Text style={styles.arrow}>→</Text>
            {picked ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Project ${picked.name}. Tap to change.`}
                onPress={() => {
                  setPickedId(null);
                  setQuery('');
                }}
                style={styles.pickedChip}>
                <Text style={styles.chipMono}>{monogram(picked.name)}</Text>
                <Text style={styles.pickedName} numberOfLines={1}>
                  {picked.name}
                </Text>
                <Text style={styles.pickedClear}>×</Text>
              </Pressable>
            ) : (
              <TextInput
                style={styles.projectInput}
                value={query}
                onChangeText={setQuery}
                placeholder="project"
                placeholderTextColor={Brand.ink500}
                autoCorrect={false}
                accessibilityLabel="Project"
                selectionColor={Brand.brass}
              />
            )}
          </View>

          {!picked ? (
            <View style={styles.results}>
              {matches.map((p) => (
                <Pressable
                  key={p.id}
                  accessibilityRole="button"
                  onPress={() => setPickedId(p.id)}
                  style={({ pressed }) => [styles.result, pressed && styles.resultPressed]}>
                  <Text style={styles.chipMono}>{monogram(p.name)}</Text>
                  <Text style={styles.resultName} numberOfLines={1}>
                    {p.name}
                  </Text>
                </Pressable>
              ))}
              {matches.length === 0 ? (
                <Text style={styles.noResults}>No project matches “{query}”.</Text>
              ) : null}
            </View>
          ) : null}

          <View style={styles.tagRow}>
            <Text style={styles.tagHint}>tag — optional</Text>
            <TagPicker value={tag} onChange={setTag} />
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}
        </ScrollView>

        <View style={styles.footer}>
          <Pressable accessibilityRole="button" onPress={onDone} style={styles.cancel}>
            <Text style={styles.cancelLabel}>Cancel</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ disabled: !canSubmit }}
            disabled={!canSubmit}
            onPress={submit}
            style={({ pressed }) => [
              styles.file,
              pressed && styles.filePressed,
              !canSubmit && styles.fileDisabled,
            ]}>
            <Text style={[styles.fileLabel, !canSubmit && styles.fileLabelDisabled]}>
              {busy ? 'Adding…' : att.isUploading ? 'Uploading…' : 'Add'}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Brand.vault800 },
  flex: { flex: 1 },
  content: { gap: BrandSpace[3], padding: BrandSpace[4] },
  title: {
    fontFamily: BrandFont.mono,
    fontSize: 11,
    letterSpacing: 11 * 0.14,
    textTransform: 'uppercase',
    color: Brand.ink500,
  },
  text: {
    minHeight: 5 * 26 + 2 * BrandSpace[3],
    padding: BrandSpace[3],
    fontFamily: BrandFont.body,
    fontSize: 18,
    lineHeight: 26,
    color: Brand.ink100,
    backgroundColor: Brand.vault700,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: BrandRadius.md,
  },
  projectField: { flexDirection: 'row', alignItems: 'center', gap: BrandSpace[3] },
  arrow: { fontFamily: BrandFont.mono, color: Brand.ink500, fontSize: 15 },
  projectInput: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 10,
    fontFamily: BrandFont.body,
    fontSize: 15,
    color: Brand.ink100,
    backgroundColor: Brand.vault700,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: BrandRadius.sm,
  },
  pickedChip: {
    flexShrink: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: BrandSpace[2],
    minHeight: 44,
    paddingHorizontal: 10,
    backgroundColor: Brand.vault700,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: BrandRadius.sm,
  },
  pickedName: { flexShrink: 1, fontFamily: BrandFont.body, fontSize: 15, color: Brand.ink100 },
  pickedClear: { fontSize: 18, color: Brand.ink500 },
  chipMono: {
    fontFamily: BrandFont.mono,
    fontSize: 11,
    color: Brand.ink300,
    backgroundColor: Brand.vault600,
    borderRadius: 3,
    paddingHorizontal: 4,
    paddingVertical: 1,
    overflow: 'hidden',
  },
  results: { gap: 2 },
  result: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: BrandSpace[2],
    minHeight: 44,
    paddingHorizontal: 10,
    borderRadius: BrandRadius.sm,
  },
  resultPressed: { backgroundColor: Brand.vault700 },
  resultName: { flexShrink: 1, fontFamily: BrandFont.body, fontSize: 15, color: Brand.ink300 },
  noResults: { fontFamily: BrandFont.body, fontSize: 14, color: Brand.ink500, padding: 10 },
  tagRow: { gap: BrandSpace[2], marginTop: BrandSpace[2] },
  tagHint: {
    fontFamily: BrandFont.mono,
    fontSize: 11,
    letterSpacing: 11 * 0.14,
    textTransform: 'uppercase',
    color: Brand.ink500,
  },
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
  cancel: { minHeight: 48, justifyContent: 'center', paddingHorizontal: BrandSpace[4] },
  cancelLabel: { fontFamily: BrandFont.body, fontSize: 15, color: Brand.ink300 },
  file: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: BrandSpace[6],
    backgroundColor: Brand.brass,
    borderRadius: BrandRadius.sm,
  },
  filePressed: { backgroundColor: Brand.brassDim },
  fileDisabled: { backgroundColor: Brand.vault600 },
  fileLabel: { fontFamily: BrandFont.body, fontWeight: '600', fontSize: 15, color: Brand.vault900 },
  fileLabelDisabled: { color: Brand.ink500 },
});
