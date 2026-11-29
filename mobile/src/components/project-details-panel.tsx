import { Linking, StyleSheet, Text, View } from 'react-native';

import type { Project } from '@core/domain';

import { LinkText } from '@/components/link-text';
import { MarkdownNotes } from '@/components/markdown-notes';
import { Brand, BrandFont, BrandSpace } from '@/constants/brand';

/**
 * The expanded "More details" body (web: ProjectDetailsPanel): the full
 * description, the free-form link list, and the Markdown maintenance notes.
 */
export function ProjectDetailsPanel({ project }: { project: Project }) {
  const { description, links, notes } = project;
  return (
    <View style={styles.panel}>
      {description ? <LinkText style={styles.description}>{description}</LinkText> : null}

      {links.length > 0 ? (
        <View style={styles.links}>
          {links.map((link, i) => (
            <Text
              key={`${link.url}-${i}`}
              accessibilityRole="link"
              accessibilityHint={link.url}
              onPress={() => void Linking.openURL(link.url)}
              style={styles.link}>
              {link.label} ↗
            </Text>
          ))}
        </View>
      ) : null}

      {notes ? (
        <View style={styles.notes} accessibilityLabel="Maintenance notes">
          <MarkdownNotes value={notes} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    gap: BrandSpace[4],
    paddingLeft: BrandSpace[3],
    borderLeftWidth: 1,
    borderLeftColor: Brand.rule,
  },
  description: { fontFamily: BrandFont.body, fontSize: 15, lineHeight: 22, color: Brand.ink300 },
  links: { gap: BrandSpace[2] },
  link: { fontFamily: BrandFont.mono, fontSize: 13, color: Brand.ink300, textDecorationLine: 'underline' },
  notes: { paddingTop: BrandSpace[2] },
});
