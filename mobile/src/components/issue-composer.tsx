import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import type { Tag } from '@core/domain';

import { AttachButtons } from '@/components/attach-buttons';
import { AttachmentStrip } from '@/components/attachment-strip';
import { TagChip } from '@/components/tag-chip';
import { TagPicker } from '@/components/tag-picker';
import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';
import { useStoreApi } from '@/data/store-provider';
import { useAttachments } from '@/media/use-attachments';

/** The always-present "add an issue" block at the top of a project's list (web: IssueComposer). */
export function IssueComposer({ projectId }: { projectId: string }) {
  const store = useStoreApi();
  const att = useAttachments();
  const [text, setText] = useState('');
  const [tag, setTag] = useState<Tag | null>(null);
  const [pickingTag, setPickingTag] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canAdd = text.trim().length > 0 && !busy && !att.isUploading && !att.hasError;

  async function add() {
    if (!canAdd) return;
    setBusy(true);
    setError(null);
    try {
      await store.createIssue({ projectId, text: text.trim(), tag, attachments: att.urls });
      att.reset();
      setText('');
      setTag(null);
      setPickingTag(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't add that.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={styles.composer}>
      <TextInput
        style={styles.input}
        value={text}
        onChangeText={setText}
        placeholder="Add an issue…"
        placeholderTextColor={Brand.ink500}
        multiline
        textAlignVertical="top"
        accessibilityLabel="New issue text"
        selectionColor={Brand.brass}
      />
      <AttachmentStrip items={att.items} onRetry={att.retry} onRemove={att.remove} />
      <AttachButtons att={att} />

      {pickingTag ? (
        <TagPicker
          value={tag}
          allowClear
          onChange={(next) => {
            setTag(next);
            setPickingTag(false);
          }}
        />
      ) : null}

      <View style={styles.controls}>
        {/* Tag sits next to Add: pick a tag, then add, in one place. */}
        <View style={styles.spacer} />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={tag ? `Tag: ${tag}. Change tag` : 'Choose a tag'}
          hitSlop={8}
          onPress={() => setPickingTag((v) => !v)}
          style={styles.tagTrigger}>
          {tag ? <TagChip tag={tag} /> : <Text style={styles.tagHint}>tag ▾</Text>}
        </Pressable>
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ disabled: !canAdd }}
          disabled={!canAdd}
          onPress={add}
          style={({ pressed }) => [styles.add, pressed && styles.addPressed, !canAdd && styles.addDisabled]}>
          <Text style={[styles.addLabel, !canAdd && styles.addLabelDisabled]}>
            {busy ? 'Adding…' : att.isUploading ? 'Uploading…' : 'Add'}
          </Text>
        </Pressable>
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  composer: {
    gap: BrandSpace[3],
    padding: BrandSpace[3],
    backgroundColor: Brand.vault800,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: BrandRadius.md,
  },
  input: {
    minHeight: 2 * 22 + 2 * BrandSpace[2],
    paddingHorizontal: BrandSpace[2],
    paddingVertical: BrandSpace[2],
    fontFamily: BrandFont.body,
    fontSize: 15,
    lineHeight: 22,
    color: Brand.ink100,
  },
  controls: { flexDirection: 'row', alignItems: 'center' },
  tagTrigger: { minHeight: 40, justifyContent: 'center', marginRight: BrandSpace[3] },
  tagHint: { fontFamily: BrandFont.mono, fontSize: 13, color: Brand.ink500 },
  spacer: { flex: 1 },
  add: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: BrandSpace[5],
    backgroundColor: Brand.brass,
    borderRadius: BrandRadius.sm,
  },
  addPressed: { backgroundColor: Brand.brassDim },
  addDisabled: { backgroundColor: Brand.vault600 },
  addLabel: { fontFamily: BrandFont.body, fontWeight: '600', fontSize: 15, color: Brand.vault900 },
  addLabelDisabled: { color: Brand.ink500 },
  error: { fontFamily: BrandFont.body, fontSize: 14, color: Brand.danger },
});
