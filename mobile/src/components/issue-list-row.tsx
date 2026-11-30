import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import type { Issue } from '@core/domain';
import { issueTimeLabel } from '@core/selectors/issue-time-label';

import { IssueActionsSheet } from '@/components/issue-actions-sheet';
import { Lightbox } from '@/components/lightbox';
import { RemoteImage } from '@/components/remote-image';
import { ongoingRow, STAMP_WIDTH, StatusStamp } from '@/components/status-stamp';
import { TagChip } from '@/components/tag-chip';
import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';
import { useStoreApi } from '@/data/store-provider';

/** The first few words of an issue, so a delete confirm names its target. */
function previewWords(text: string, count = 7): string {
  const words = text.trim().split(/\s+/);
  return words.slice(0, count).join(' ') + (words.length > count ? '…' : '');
}

/**
 * One issue on the project screen (web: IssueListRow + ui/IssueRow): stamp,
 * text, tag + time, and the `⋯` actions. `done` strikes the text through;
 * `dismissed` mutes it but never strikes it — the two must stay distinct.
 */
export function IssueListRow({
  issue,
  now,
  onEditStart,
}: {
  issue: Issue;
  now: number;
  /** Editing began: the screen scrolls this row above the keyboard. */
  onEditStart?: () => void;
}) {
  const store = useStoreApi();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(issue.text);
  const [menuOpen, setMenuOpen] = useState(false);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const count = issue.attachments.length;

  // autoFocus fires while the actions sheet is still closing, and the focus
  // (and keyboard) gets lost; focus once the sheet is gone instead.
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  useEffect(() => {
    if (!editing) return;
    const t = setTimeout(() => inputRef.current?.focus(), 350);
    return () => clearTimeout(t);
  }, [editing]);

  async function save() {
    const trimmed = draft.trim();
    if (!trimmed) return;
    if (trimmed !== issue.text) await store.updateIssueText(issue.id, trimmed);
    setEditing(false);
  }

  function confirmDelete() {
    Alert.alert(
      'Delete this issue?',
      `“${previewWords(issue.text)}” moves to Deleted issues. Purge in Settings removes it for good.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => void store.deleteIssue(issue.id) },
      ],
    );
  }

  if (editing) {
    return (
      <View style={styles.editRow}>
        <TextInput
          ref={inputRef}
          style={styles.editInput}
          value={draft}
          onChangeText={setDraft}
          multiline
          textAlignVertical="top"
          accessibilityLabel="Edit issue text"
          selectionColor={Brand.brass}
        />
        <View style={styles.editActions}>
          <Pressable accessibilityRole="button" onPress={() => setEditing(false)} style={styles.editBtn}>
            <Text style={styles.cancelLabel}>Cancel</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={save} style={[styles.editBtn, styles.saveBtn]}>
            <Text style={styles.saveLabel}>Save</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.row, issue.status === 'ongoing' && ongoingRow(BrandSpace[2])]}>
      <StatusStamp status={issue.status} />
      <View style={styles.body}>
        <Text
          style={[
            styles.text,
            issue.status === 'done' && styles.done,
            issue.status === 'dismissed' && styles.dismissed,
          ]}>
          {issue.text}
        </Text>
        {count > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.thumbs}>
            {issue.attachments.map((url, i) => (
              <Pressable
                key={`${url}-${i}`}
                accessibilityRole="imagebutton"
                accessibilityLabel={`View image ${i + 1} of ${count}`}
                onPress={() => setLightbox(i)}
                style={styles.thumb}>
                <RemoteImage url={url} style={styles.thumbImage} contentFit="cover" />
              </Pressable>
            ))}
          </ScrollView>
        ) : null}
        <View style={styles.trailing}>
          <TagChip tag={issue.tag} />
          <Text style={styles.time}>{issueTimeLabel(issue.createdAt, now)}</Text>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Issue actions"
        hitSlop={8}
        onPress={() => setMenuOpen(true)}
        style={({ pressed }) => [styles.menuBtn, pressed && styles.menuBtnPressed]}>
        <Text style={styles.menuGlyph}>⋯</Text>
      </Pressable>

      {menuOpen ? (
        <IssueActionsSheet
          issue={issue}
          onClose={() => setMenuOpen(false)}
          onEditText={() => {
            setDraft(issue.text);
            setEditing(true);
            onEditStart?.();
          }}
          onSetTag={(tag) => void store.setIssueTag(issue.id, tag)}
          onSetStatus={(status) => void store.setIssueStatus(issue.id, status)}
          onDelete={confirmDelete}
        />
      ) : null}
      {lightbox !== null ? (
        <Lightbox
          urls={issue.attachments}
          index={lightbox}
          onClose={() => setLightbox(null)}
          onIndexChange={setLightbox}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: BrandSpace[3],
    paddingVertical: BrandSpace[3],
    paddingLeft: BrandSpace[2],
  },
  body: { flex: 1, gap: BrandSpace[2] },
  text: { fontFamily: BrandFont.body, fontSize: 15, lineHeight: 22, color: Brand.ink100 },
  done: { textDecorationLine: 'line-through', color: Brand.ink500 },
  dismissed: { color: Brand.ink500 },
  trailing: { flexDirection: 'row', alignItems: 'center', gap: BrandSpace[2] },
  thumbs: { gap: BrandSpace[2] },
  thumb: {
    width: 64,
    height: 64,
    borderRadius: BrandRadius.sm,
    borderWidth: 1,
    borderColor: Brand.rule,
    overflow: 'hidden',
    backgroundColor: Brand.vault700,
  },
  thumbImage: { width: '100%', height: '100%' },
  time: { fontFamily: BrandFont.mono, fontSize: 13, color: Brand.ink500, fontVariant: ['tabular-nums'] },
  menuBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BrandRadius.sm,
    marginTop: -8,
  },
  menuBtnPressed: { backgroundColor: Brand.vault700 },
  menuGlyph: { fontSize: 20, color: Brand.ink500 },
  editRow: {
    gap: BrandSpace[2],
    paddingVertical: BrandSpace[3],
    paddingLeft: BrandSpace[2] + STAMP_WIDTH + BrandSpace[3],
  },
  editInput: {
    minHeight: 2 * 22 + 2 * BrandSpace[3],
    padding: BrandSpace[3],
    fontFamily: BrandFont.body,
    fontSize: 15,
    lineHeight: 22,
    color: Brand.ink100,
    backgroundColor: Brand.vault700,
    borderWidth: 1,
    borderColor: Brand.brass,
    borderRadius: BrandRadius.sm,
  },
  editActions: { flexDirection: 'row', justifyContent: 'flex-end', gap: BrandSpace[2] },
  editBtn: { minHeight: 44, justifyContent: 'center', paddingHorizontal: BrandSpace[4], borderRadius: BrandRadius.sm },
  saveBtn: { backgroundColor: Brand.brass },
  cancelLabel: { fontFamily: BrandFont.body, fontSize: 15, color: Brand.ink300 },
  saveLabel: { fontFamily: BrandFont.body, fontWeight: '600', fontSize: 15, color: Brand.vault900 },
});
