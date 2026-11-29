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
} as const;

export const BrandSpace = { 1: 4, 2: 8, 3: 12, 4: 16, 5: 24, 6: 32, 7: 48 } as const;
export const BrandRadius = { sm: 4, md: 8, lg: 12 } as const;
