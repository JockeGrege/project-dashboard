import { Pressable, StyleSheet, Text, View } from 'react-native';

import type { FeedRow as FeedRowData } from '@core/domain';
import { issueTimeLabel } from '@core/selectors/issue-time-label';

import { ongoingRow, StatusStamp } from '@/components/status-stamp';
import { TagChip } from '@/components/tag-chip';
import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';

/**
 * One row of the board's recent-issues feed (web: ui/IssueRow with `to`):
 * stamp, text clamped to 3 lines, then tag, project, image count and age.
 * The whole row opens its project; thumbnails stay on the project screen.
 */
export function FeedRow({ row, now, onPress }: { row: FeedRowData; now: number; onPress: () => void }) {
  const { issue, project } = row;
  const count = issue.attachments.length;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityHint={`Opens ${project.name}`}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        issue.status === 'ongoing' && ongoingRow(BrandSpace[2]),
        pressed && styles.pressed,
      ]}>
      <StatusStamp status={issue.status} />
      <View style={styles.body}>
        <Text
          numberOfLines={3}
          style={[
            styles.text,
            issue.status === 'done' && styles.done,
            issue.status === 'dismissed' && styles.dismissed,
          ]}>
          {issue.text}
        </Text>
        <View style={styles.trailing}>
          <TagChip tag={issue.tag} />
          <Text style={styles.project} numberOfLines={1}>
            {project.name}
          </Text>
          {count > 0 ? (
            <Text style={styles.meta}>
              {count} image{count === 1 ? '' : 's'}
            </Text>
          ) : null}
          <Text style={styles.meta}>{issueTimeLabel(issue.createdAt, now)}</Text>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: BrandSpace[3],
    paddingVertical: BrandSpace[3],
    paddingHorizontal: BrandSpace[2],
    borderRadius: BrandRadius.sm,
  },
  pressed: { backgroundColor: Brand.vault800 },
  body: { flex: 1, gap: BrandSpace[2] },
  text: { fontFamily: BrandFont.body, fontSize: 15, lineHeight: 22, color: Brand.ink100 },
  done: { textDecorationLine: 'line-through', color: Brand.ink500 },
  dismissed: { color: Brand.ink500 },
  trailing: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: BrandSpace[2] },
  project: { flexShrink: 1, fontFamily: BrandFont.mono, fontSize: 13, color: Brand.ink300 },
  meta: { fontFamily: BrandFont.mono, fontSize: 13, color: Brand.ink500, fontVariant: ['tabular-nums'] },
});
