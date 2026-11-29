import { describe, expect, it } from "vitest";
import { tokensToCss } from "./tokens";

/** Parse `--name: value;` declarations out of the generated CSS. */
function declarations(css: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const m of css.matchAll(/--([\w-]+):\s*([^;]+);/g)) out.set(m[1]!, m[2]!.trim());
  return out;
}

// The values src/styles/tokens.css held before the tokens moved to
// src/design/tokens.ts. Moving them must not change a single pixel.
const BEFORE: Record<string, string> = {
  "vault-900": "#151617",
  "vault-800": "#1c1d1e",
  "vault-700": "#242526",
  "vault-600": "#2e2f30",
  rule: "#36373a",
  "ink-100": "#f2eee6",
  "ink-300": "#c9c3b5",
  "ink-500": "#8a8579",
  sand: "#d8c5a5",
  brass: "#c59a55",
  "brass-dim": "#7c6537",
  "brass-glow": "rgba(197, 154, 85, 0.25)",
  "tag-bug-fg": "#f1707b",
  "tag-bug-bg": "#37181d",
  "tag-enhancement-fg": "#4fd1b5",
  "tag-enhancement-bg": "#10322c",
  "tag-documentation-fg": "#6ca9f5",
  "tag-documentation-bg": "#16283f",
  "tag-question-fg": "#c99bf0",
  "tag-question-bg": "#291e3c",
  "tag-untagged-fg": "#8a93a2",
  // Added in Phase 3 step 6 (owner-approved on the phone).
  "tag-feature-fg": "#b5d96b",
  "tag-feature-bg": "#26301a",
  "tag-design-fg": "#f28cc0",
  "tag-design-bg": "#3a1b2d",
  ongoing: "#f0904a",
  "ongoing-tint": "rgba(240, 144, 74, 0.10)",
  "text-display-xl": "34px",
  "text-display-l": "24px",
  "text-heading-m": "16px",
  "text-body": "15px",
  "text-small": "13px",
  "text-mono-xs": "12px",
  "text-tab": "11px",
  "leading-tight": "1.1",
  "leading-snug": "1.2",
  "leading-normal": "1.3",
  "leading-relaxed": "1.5",
  "track-tab": "0.14em",
  "track-mono": "0.02em",
  "track-display": "-0.01em",
  "track-wordmark": "0.18em",
  "track-slogan": "0.24em",
  "sp-1": "4px",
  "sp-2": "8px",
  "sp-3": "12px",
  "sp-4": "16px",
  "sp-5": "24px",
  "sp-6": "32px",
  "sp-7": "48px",
  "sp-8": "64px",
  "radius-sm": "4px",
  "radius-md": "8px",
  "radius-lg": "12px",
};

describe("design tokens → CSS", () => {
  const generated = declarations(tokensToCss());

  it("reproduces every value the hand-written stylesheet had", () => {
    for (const [name, value] of Object.entries(BEFORE)) {
      expect(generated.get(name), `--${name}`).toBe(value);
    }
  });

  it("emits nothing beyond the shared set (web-only tokens stay in tokens.css)", () => {
    expect([...generated.keys()].sort()).toEqual(Object.keys(BEFORE).sort());
  });

  it("is a single :root block", () => {
    expect(tokensToCss()).toMatch(/^\/\*.*\*\/\n:root \{\n[\s\S]*\n\}\n$/);
  });
});
