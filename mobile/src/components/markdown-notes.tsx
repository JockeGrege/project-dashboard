import { Fragment } from 'react';
import { StyleSheet, View } from 'react-native';
import { useMarkdown } from 'react-native-marked';

import { Brand, BrandFont, BrandRadius, BrandSpace } from '@/constants/brand';

/**
 * Markdown maintenance notes (web: ui/Markdown). react-native-marked uses the
 * same parser as the web (marked 18), renders to native components, and
 * renders raw HTML as plain text — nothing in a note executes. The hook
 * (not the <Markdown> component) avoids a list nested inside the project
 * screen's list. Styles mirror the web's `.prose`.
 */
export function MarkdownNotes({ value }: { value: string }) {
  const elements = useMarkdown(value, {
    colorScheme: 'dark',
    theme: { colors: { text: Brand.ink300, link: Brand.ink100, code: Brand.vault900, border: Brand.rule } },
    styles: markdownStyles,
  });
  return (
    <View style={styles.prose}>
      {elements.map((el, i) => (
        <Fragment key={i}>{el}</Fragment>
      ))}
    </View>
  );
}

const heading = {
  fontFamily: BrandFont.display,
  fontWeight: '600' as const,
  color: Brand.ink100,
  marginTop: BrandSpace[4],
  marginBottom: BrandSpace[2],
};

const markdownStyles = {
  text: { fontFamily: BrandFont.body, fontSize: 15, lineHeight: 23, color: Brand.ink300 },
  paragraph: { marginBottom: BrandSpace[3], paddingVertical: 0 },
  strong: { fontFamily: BrandFont.body, fontWeight: '600' as const, color: Brand.ink100 },
  link: { color: Brand.ink100, textDecorationLine: 'underline' as const },
  h1: { ...heading, fontSize: 20, lineHeight: 26 },
  h2: { ...heading, fontSize: 15, lineHeight: 21 },
  h3: { ...heading, fontSize: 15, lineHeight: 21 },
  h4: { ...heading, fontSize: 15, lineHeight: 21 },
  codespan: {
    fontFamily: BrandFont.mono,
    fontSize: 13.5,
    color: Brand.ink100,
    backgroundColor: Brand.vault900,
  },
  code: {
    backgroundColor: Brand.vault900,
    borderWidth: 1,
    borderColor: Brand.rule,
    borderRadius: BrandRadius.md,
    padding: BrandSpace[3],
    marginBottom: BrandSpace[3],
  },
  codeText: { fontFamily: BrandFont.mono, fontSize: 13, lineHeight: 19, color: Brand.ink100 },
  blockquote: { borderLeftWidth: 2, borderLeftColor: Brand.rule, paddingLeft: BrandSpace[3], marginBottom: BrandSpace[3] },
  hr: { backgroundColor: Brand.rule, height: 1, marginVertical: BrandSpace[3] },
  list: { marginBottom: BrandSpace[3] },
  li: { fontFamily: BrandFont.body, fontSize: 15, lineHeight: 23, color: Brand.ink300 },
  table: { borderColor: Brand.rule },
  tableCell: { borderColor: Brand.rule, padding: BrandSpace[2] },
};

const styles = StyleSheet.create({
  prose: { gap: 0 },
});
