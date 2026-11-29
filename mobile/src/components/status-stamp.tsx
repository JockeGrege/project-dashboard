import { StyleSheet, Text } from 'react-native';

import type { IssueStatus } from '@core/domain';

import { Brand, BrandFont } from '@/constants/brand';

const GLYPH: Record<IssueStatus, string> = { open: '▪', done: '✓', dismissed: '╱' };
const LABEL: Record<IssueStatus, string> = { open: 'Open', done: 'Done', dismissed: 'Dismissed' };

/**
 * The signature mark in the ledger gutter (web: src/ui/StatusStamp.tsx):
 * filled square = open, check = done, slash = dismissed. Done and dismissed
 * must never look alike.
 */
export function StatusStamp({ status }: { status: IssueStatus }) {
  return (
    <Text
      accessibilityRole="image"
      accessibilityLabel={LABEL[status]}
      style={[styles.stamp, status === 'open' ? styles.open : styles.resolved]}>
      {GLYPH[status]}
    </Text>
  );
}

export const STAMP_WIDTH = 20;

const styles = StyleSheet.create({
  stamp: {
    width: STAMP_WIDTH,
    textAlign: 'center',
    fontFamily: BrandFont.mono,
    fontSize: 16,
    lineHeight: 24,
  },
  open: { color: Brand.ink100 },
  resolved: { color: Brand.ink500 },
});
