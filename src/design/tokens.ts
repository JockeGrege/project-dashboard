/**
 * Design tokens shared by both apps — the single source of truth for colour,
 * spacing, radii and type scale. See DESIGN.md §4.
 *
 * - Web: vite.config.ts turns these into CSS custom properties
 *   (`virtual:design-tokens.css`, via `tokensToCss`), so `var(--ink-100)` etc.
 *   keep working everywhere. Web-only values (font stacks, motion, shadows,
 *   layout widths) stay in src/styles/tokens.css.
 * - Android: mobile/src/constants/brand.ts reads these values, so a change
 *   here lands on both platforms.
 *
 * Dark-only product (an instrument panel); there is no light theme. Palette is
 * the Hypomone identity: warm charcoal, antique gold, warm ivory.
 * Pure data — no imports, safe for Node (vite config), the browser and RN.
 */

export const colour = {
  // ---- surfaces ----
  "vault-900": "#151617", // charcoal — app background
  "vault-800": "#1c1d1e", // panel / bay background
  "vault-700": "#242526", // graphite — card background
  "vault-600": "#2e2f30", // hover / raised
  rule: "#36373a", // hairlines, borders, the stamp gutter rule

  // ---- ink ----
  "ink-100": "#f2eee6", // warm ivory — primary text
  "ink-300": "#c9c3b5", // secondary text, metadata
  "ink-500": "#8a8579", // muted — dismissed issues, timestamps, disabled
  sand: "#d8c5a5", // secondary neutral — supporting graphics, rare fills

  // ---- the one control colour ----
  brass: "#c59a55", // antique gold — capture affordance + focus rings ONLY
  "brass-dim": "#7c6537", // gold, pressed
  "brass-glow": "rgba(197, 154, 85, 0.25)", // focus ring halo

  // ---- tag colours (fixed, GitHub-derived; always a filled pill) ----
  "tag-bug-fg": "#f1707b",
  "tag-bug-bg": "#37181d",
  "tag-enhancement-fg": "#4fd1b5",
  "tag-enhancement-bg": "#10322c",
  "tag-documentation-fg": "#6ca9f5",
  "tag-documentation-bg": "#16283f",
  "tag-question-fg": "#c99bf0",
  "tag-question-bg": "#291e3c",
  "tag-feature-fg": "#b5d96b",
  "tag-feature-bg": "#26301a",
  "tag-design-fg": "#f28cc0",
  "tag-design-bg": "#3a1b2d",
  // Ongoing status: the gutter mark / row edge, and the row's 10% tint.
  ongoing: "#f0904a",
  "ongoing-tint": "rgba(240, 144, 74, 0.10)",
  "tag-untagged-fg": "#8a93a2",
} as const;

/** 4px base scale, in px. */
export const space = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48, 8: 64 } as const;

/** Corner radii, in px. */
export const radius = { sm: 4, md: 8, lg: 12 } as const;

/** Type sizes, in px. */
export const textSize = {
  "display-xl": 34,
  "display-l": 24,
  "heading-m": 16,
  body: 15,
  small: 13,
  "mono-xs": 12,
  tab: 11,
} as const;

/** Line heights, unitless multipliers. */
export const leading = { tight: 1.1, snug: 1.2, normal: 1.3, relaxed: 1.5 } as const;

/** Letter-spacing, in em (multiply by the font size for px on Android). */
export const tracking = {
  tab: 0.14,
  mono: 0.02,
  display: -0.01,
  wordmark: 0.18, // HYPOMONE, monumental and calm
  slogan: 0.24, // IMPROVE, NEVER STOP.
} as const;

/** The CSS custom-property declarations for the web, one per line. */
export function tokensToCss(): string {
  const lines: string[] = [];
  for (const [name, value] of Object.entries(colour)) lines.push(`--${name}: ${value};`);
  for (const [name, value] of Object.entries(space)) lines.push(`--sp-${name}: ${value}px;`);
  for (const [name, value] of Object.entries(radius)) lines.push(`--radius-${name}: ${value}px;`);
  for (const [name, value] of Object.entries(textSize)) lines.push(`--text-${name}: ${value}px;`);
  for (const [name, value] of Object.entries(leading)) lines.push(`--leading-${name}: ${value};`);
  for (const [name, value] of Object.entries(tracking)) lines.push(`--track-${name}: ${value}em;`);
  return `/* Generated from src/design/tokens.ts — edit there, not here. */\n:root {\n${lines
    .map((l) => `  ${l}`)
    .join("\n")}\n}\n`;
}
