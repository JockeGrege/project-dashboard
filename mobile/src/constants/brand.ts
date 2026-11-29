// Hand-copied from the web app's src/styles/tokens.css. Temporary: Phase 3
// ("shared design tokens") replaces this with one source both apps read, so
// a colour change is made once. Until then, change both files together.

export const Brand = {
  vault900: '#151617', // charcoal — app background
  vault800: '#1c1d1e', // panel background
  vault700: '#242526', // graphite — card background
  vault600: '#2e2f30', // raised / disabled
  rule: '#36373a', // hairlines, borders
  ink100: '#f2eee6', // warm ivory — primary text
  ink300: '#c9c3b5', // secondary text
  ink500: '#8a8579', // muted
  brass: '#c59a55', // antique gold — primary action + focus only
  brassDim: '#7c6537',
  danger: '#f1707b', // --tag-bug-fg, reused for errors as on the web
  untagged: '#8a93a2', // --tag-untagged-fg
} as const;

/** Embedded at build time by the expo-font plugin (app.json); pick weights with fontWeight. */
export const BrandFont = {
  wordmark: 'Cinzel', // 600
  display: 'BricolageGrotesque', // 600 — headings (project name)
  body: 'IBMPlexSans', // 400, 600
  mono: 'IBMPlexMono', // 400, 500
} as const;

/** --tag-*-fg / --tag-*-bg — the colours TAG_META's CSS variables resolve to on the web. */
export const BrandTag = {
  bug: { fg: '#f1707b', bg: '#37181d' },
  enhancement: { fg: '#4fd1b5', bg: '#10322c' },
  documentation: { fg: '#6ca9f5', bg: '#16283f' },
  question: { fg: '#c99bf0', bg: '#291e3c' },
} as const;

export const BrandSpace = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48 } as const;
export const BrandRadius = { sm: 4, md: 8, lg: 12 } as const;
