import { TAGS, type Tag } from '@core/domain';
import { colour, radius, space } from '@core/design/tokens';

// The Android app's view of the shared design tokens (src/design/tokens.ts —
// the same file the web turns into CSS variables). Edit values there; this
// file only maps them to the camelCase names the screens use.

export const Brand = {
  vault900: colour['vault-900'], // charcoal — app background
  vault800: colour['vault-800'], // panel background
  vault700: colour['vault-700'], // graphite — card background
  vault600: colour['vault-600'], // raised / disabled
  rule: colour.rule, // hairlines, borders
  ink100: colour['ink-100'], // warm ivory — primary text
  ink300: colour['ink-300'], // secondary text
  ink500: colour['ink-500'], // muted
  brass: colour.brass, // antique gold — primary action + focus only
  brassDim: colour['brass-dim'],
  danger: colour['tag-bug-fg'], // reused for errors, as on the web
  untagged: colour['tag-untagged-fg'],
  ongoing: colour.ongoing, // ongoing status: gutter mark + row edge
  ongoingTint: colour['ongoing-tint'], // ongoing row wash (10%)
} as const;

/** Embedded at build time by the expo-font plugin (app.json); pick weights with fontWeight. */
export const BrandFont = {
  wordmark: 'Cinzel', // 600
  display: 'BricolageGrotesque', // 600 — headings (project name)
  body: 'IBMPlexSans', // 400, 600
  mono: 'IBMPlexMono', // 400, 500
} as const;

/** Each tag's pill colours — the same values the web's `--tag-*-fg/bg` variables hold. */
export const BrandTag = Object.fromEntries(
  TAGS.map((tag) => [tag, { fg: colour[`tag-${tag}-fg`], bg: colour[`tag-${tag}-bg`] }]),
) as Record<Tag, { fg: string; bg: string }>;

export const BrandSpace = space;
export const BrandRadius = radius;
