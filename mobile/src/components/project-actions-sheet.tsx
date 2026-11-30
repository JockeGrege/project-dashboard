import { Alert, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Project } from '@core/domain';
import {
  deleteProjectBody,
  deleteProjectTitle,
  lifecycleActions,
  type LifecycleAction,
} from '@core/selectors/lifecycle-actions';

import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';

interface ProjectActionsSheetProps {
  project: Project;
  onClose: () => void;
  onMove: (action: LifecycleAction) => void;
  /** The host confirms, then deletes and leaves the screen. */
  onDelete: () => void;
}

/**
 * Project-level actions as a bottom sheet: the native counterpart of the web's
 * ProjectMenu popover, same items in the same order.
 */
export function ProjectActionsSheet({ project, onClose, onMove, onDelete }: ProjectActionsSheetProps) {
  const insets = useSafeAreaInsets();
  const act = (fn: () => void) => () => {
    onClose();
    fn();
  };

  return (
    <Modal transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close actions" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + BrandSpace[3] }]}>
        <Text style={styles.title} numberOfLines={1}>
          {project.name}
        </Text>
        {lifecycleActions(project.lifecycle).map((a) => (
          <Item key={a.lifecycle} label={a.label} onPress={act(() => onMove(a))} />
        ))}
        <View style={styles.separator} />
        <Item label="Delete project…" danger onPress={act(onDelete)} />
      </View>
    </Modal>
  );
}

/**
 * The delete confirm, shared by the project screen and the board's long-press
 * so the wording can't drift (web: ProjectDetail's ConfirmDialog).
 */
export function confirmDeleteProjects(
  projects: readonly Project[],
  issueCount: number,
  onConfirm: () => void,
) {
  Alert.alert(deleteProjectTitle(projects), deleteProjectBody(issueCount, projects.length), [
    { text: 'Cancel', style: 'cancel' },
    {
      text: projects.length === 1 ? 'Delete project' : `Delete ${projects.length}`,
      style: 'destructive',
      onPress: onConfirm,
    },
  ]);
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
  title: {
    paddingHorizontal: BrandSpace[3],
    paddingVertical: BrandSpace[2],
    fontFamily: BrandFont.mono,
    fontSize: 11,
    letterSpacing: 11 * 0.14,
    textTransform: 'uppercase',
    color: Brand.ink500,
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
  separator: { height: 1, backgroundColor: Brand.rule, marginVertical: BrandSpace[1] },
});
