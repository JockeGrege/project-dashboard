import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Issue, IssueStatus, Tag } from '@core/domain';

import { TagPicker } from '@/components/tag-picker';
import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';

interface IssueActionsSheetProps {
  issue: Issue;
  onClose: () => void;
  onEditText: () => void;
  onSetTag: (tag: Tag | null) => void;
  onSetStatus: (status: IssueStatus) => void;
  /** The host confirms before the soft delete. */
  onDelete: () => void;
}

/**
 * Per-issue actions as a bottom sheet — the native counterpart of the web's
 * `⋯` RowMenu popover, with the same items in the same order. Android's Back
 * button and a tap on the backdrop close it.
 */
export function IssueActionsSheet({
  issue,
  onClose,
  onEditText,
  onSetTag,
  onSetStatus,
  onDelete,
}: IssueActionsSheetProps) {
  const insets = useSafeAreaInsets();
  const act = (fn: () => void) => () => {
    onClose();
    fn();
  };

  return (
    <Modal transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close actions" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + BrandSpace[3] }]}>
        {/* Resolutions first: closing an issue is the most common action. */}
        {issue.status !== 'done' ? (
          <Item
            label={issue.status === 'open' ? 'Mark done' : 'Mark done instead'}
            onPress={act(() => onSetStatus('done'))}
          />
        ) : null}
        {issue.status !== 'dismissed' ? (
          <Item
            label={issue.status === 'open' ? 'Dismiss' : 'Dismiss instead'}
            onPress={act(() => onSetStatus('dismissed'))}
          />
        ) : null}
        {issue.status !== 'open' ? <Item label="Reopen" onPress={act(() => onSetStatus('open'))} /> : null}

        <Separator />
        <Item label="Edit text" onPress={act(onEditText)} />

        <Separator />
        <Text style={styles.label}>Tag</Text>
        <View style={styles.tagWrap}>
          <TagPicker
            value={issue.tag}
            allowClear
            onChange={(next) => {
              onClose();
              onSetTag(next);
            }}
          />
        </View>

        <Separator />
        <Item label="Delete" danger onPress={act(onDelete)} />
      </View>
    </Modal>
  );
}

function Item({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}>
      <Text style={[styles.itemLabel, danger && styles.danger]}>{label}</Text>
    </Pressable>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' },
  sheet: {
    paddingTop: BrandSpace[3],
    paddingHorizontal: BrandSpace[2],
    backgroundColor: Brand.vault800,
    borderTopLeftRadius: BrandRadius.lg,
    borderTopRightRadius: BrandRadius.lg,
    borderTopWidth: 1,
    borderColor: Brand.rule,
  },
  item: {
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: BrandSpace[3],
    borderRadius: BrandRadius.sm,
  },
  itemPressed: { backgroundColor: Brand.vault700 },
  itemLabel: { fontFamily: BrandFont.body, fontSize: 16, color: Brand.ink100 },
  danger: { color: Brand.danger },
  label: {
    paddingHorizontal: BrandSpace[3],
    paddingTop: BrandSpace[2],
    fontFamily: BrandFont.mono,
    fontSize: 11,
    letterSpacing: 11 * 0.14,
    textTransform: 'uppercase',
    color: Brand.ink500,
  },
  tagWrap: { paddingHorizontal: BrandSpace[3], paddingVertical: BrandSpace[3] },
  separator: { height: 1, backgroundColor: Brand.rule, marginVertical: BrandSpace[1] },
});
