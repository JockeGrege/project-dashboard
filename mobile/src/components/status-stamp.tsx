import { StyleSheet, Text, type ViewStyle } from 'react-native';

import type { IssueStatus } from '@core/domain';

import { Brand, BrandFont, BrandRadius } from '@/constants/brand';

const GLYPH: Record<IssueStatus, string> = { open: '▪', ongoing: '◐', done: '✓', dismissed: '╱' };
const LABEL: Record<IssueStatus, string> = { open: 'Open', ongoing: 'Ongoing', done: 'Done', dismissed: 'Dismissed' };

/**
 * The signature mark in the ledger gutter (web: src/ui/StatusStamp.tsx):
 * filled square = open, half circle = ongoing, check = done, slash = dismissed. Done and dismissed
 * must never look alike.
 */
export function StatusStamp({ status }: { status: IssueStatus }) {
  return (
    <Text
      accessibilityRole="image"
      accessibilityLabel={LABEL[status]}
      style={[styles.stamp, styles[status === 'done' || status === 'dismissed' ? 'resolved' : status]]}>
      {GLYPH[status]}
    </Text>
  );
}

export const STAMP_WIDTH = 20;

/**
 * Row style for an ongoing issue (web: IssueRow `data-ongoing`): a light orange
 * wash and a thin orange left edge. The edge eats 2px of the row's left padding
 * so the text doesn't shift when an issue becomes ongoing.
 */
export const ongoingRow = (paddingLeft: number): ViewStyle => ({
  backgroundColor: Brand.ongoingTint,
  borderLeftWidth: 2,
  borderLeftColor: Brand.ongoing,
  borderRadius: BrandRadius.sm,
  paddingLeft: paddingLeft - 2,
});

const styles = StyleSheet.create({
  stamp: {
    width: STAMP_WIDTH,
    textAlign: 'center',
    fontFamily: BrandFont.mono,
    fontSize: 16,
    lineHeight: 24,
  },
  open: { color: Brand.ink100 },
  ongoing: { color: Brand.ongoing },
  resolved: { color: Brand.ink500 },
});
