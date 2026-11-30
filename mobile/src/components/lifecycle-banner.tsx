import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { Project } from '@core/domain';
import { lifecycleActions, type LifecycleAction } from '@core/selectors/lifecycle-actions';

import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';

const COPY = {
  inactive: {
    title: 'Inactive',
    body: 'Dimmed and sorted last on the board. Its issues still show in the feed.',
  },
  archived: {
    title: 'Archived',
    body: 'Off the board and the recent feed. You can still find it in search.',
  },
} as const;

/** Native counterpart of the web LifecycleBanner: why it looks different, and the way back. */
export function LifecycleBanner({
  project,
  onMove,
}: {
  project: Project;
  onMove: (action: LifecycleAction) => void;
}) {
  if (project.lifecycle === 'active') return null;
  const copy = COPY[project.lifecycle];
  const back = lifecycleActions(project.lifecycle)[0]!;
  return (
    <View style={styles.banner}>
      <View style={styles.text}>
        <Text style={styles.title}>{copy.title}</Text>
        <Text style={styles.body}>{copy.body}</Text>
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => onMove(back)}
        style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}>
        <Text style={styles.buttonLabel}>{back.label}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: BrandSpace[3],
    padding: BrandSpace[3],
    backgroundColor: Brand.vault800,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: Brand.rule,
    borderRadius: BrandRadius.md,
  },
  text: { flex: 1, gap: 2 },
  title: {
    fontFamily: BrandFont.mono,
    fontSize: 11,
    letterSpacing: 11 * 0.14,
    textTransform: 'uppercase',
    color: Brand.ink100,
  },
  body: { fontFamily: BrandFont.body, fontSize: 13, lineHeight: 18, color: Brand.ink500 },
  button: {
    minHeight: 36,
    justifyContent: 'center',
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: BrandRadius.sm,
  },
  buttonPressed: { borderColor: Brand.ink500 },
  buttonLabel: {
    fontFamily: BrandFont.mono,
    fontSize: 12,
    letterSpacing: 12 * 0.14,
    textTransform: 'uppercase',
    color: Brand.ink100,
  },
});
