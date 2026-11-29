/**
 * Rasterises the Hypomone mark into the PWA / Apple PNG icons and the Android
 * app's launcher, adaptive, themed and splash icons — one source for both apps.
 *
 *   node scripts/gen-icons.mjs                # everything
 *   node scripts/gen-icons.mjs --only=web     # public/ only
 *   node scripts/gen-icons.mjs --only=android # mobile/assets/images/ only
 *
 * Uses the Chromium that Playwright already installs. The SVG geometry is kept
 * in sync by hand with public/symbol.svg, src/ui/AnvilMark.tsx and
 * mobile/src/components/anvil-mark.tsx.
 */
import { chromium } from "playwright";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PUBLIC_DIR = fileURLToPath(new URL("../public/", import.meta.url));
const ANDROID_DIR = fileURLToPath(new URL("../mobile/assets/images/", import.meta.url));

/** Inner markup of the mark (anvil + sparks + raised hammer), fill inherited. */
const MARK = `
  <path d="M84 268 Q126 244 168 244 L424 244 L424 296 L388 296 Q384 328 360 360 L360 380 Q378 408 424 412 L440 452 L128 452 L144 412 Q194 408 216 380 L216 360 Q192 328 188 296 L168 296 Q126 296 84 268 Z"/>
  <path d="M210 244 L224 236 L178 196 Z"/>
  <path d="M226 248 L238 243 L216 186 Z"/>
  <path d="M242 245 L251 252 L264 192 Z"/>
  <g transform="rotate(-34 235 170)"><rect x="202" y="112" width="66" height="116" rx="10"/><rect x="254" y="151" width="196" height="38" rx="17"/></g>`;
const CHARCOAL = "#151617";
const GOLD = "#C59A55";

/** Mark bounding-box centre inside its own 512 viewBox. */
const CX = 262;
const CY = 246;

function markup({ size, radius, scale, fill = GOLD, transparent = false }) {
  const tx = (256 - CX * scale).toFixed(2);
  const ty = (256 - CY * scale).toFixed(2);
  const bg = transparent
    ? ""
    : radius > 0
      ? `<rect width="512" height="512" rx="${radius}" fill="${CHARCOAL}"/>`
      : `<rect width="512" height="512" fill="${CHARCOAL}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="${size}" height="${size}">${bg}<g transform="translate(${tx} ${ty}) scale(${scale})" fill="${fill}">${MARK}</g></svg>`;
}

const TARGETS = [
  { group: "web", dir: PUBLIC_DIR, file: "pwa-192.png", size: 192, radius: 42, scale: 0.8 },
  { group: "web", dir: PUBLIC_DIR, file: "pwa-512.png", size: 512, radius: 112, scale: 0.8 },
  // maskable: full-bleed, art kept well inside the safe zone
  { group: "web", dir: PUBLIC_DIR, file: "pwa-maskable-512.png", size: 512, radius: 0, scale: 0.64 },
  { group: "web", dir: PUBLIC_DIR, file: "apple-touch-icon.png", size: 180, radius: 0, scale: 0.8 },
  // Android legacy launcher icon: full-bleed (the launcher applies its own mask)
  { group: "android", dir: ANDROID_DIR, file: "icon.png", size: 1024, radius: 0, scale: 0.72 },
  // Adaptive icon layers: the launcher masks to a circle/squircle using the
  // inner ~61% as the safe zone, so the art stays small; the background is the
  // plain charcoal colour set in mobile/app.json.
  { group: "android", dir: ANDROID_DIR, file: "android-icon-foreground.png", size: 1024, radius: 0, scale: 0.56, transparent: true },
  // Themed (Android 13+) icon: white silhouette, tinted by the system.
  { group: "android", dir: ANDROID_DIR, file: "android-icon-monochrome.png", size: 1024, radius: 0, scale: 0.56, transparent: true, fill: "#FFFFFF" },
  // Splash: gold mark on the charcoal splash background (mobile/app.json).
  { group: "android", dir: ANDROID_DIR, file: "splash-icon.png", size: 1024, radius: 0, scale: 0.9, transparent: true },
];

const only = process.argv.find((a) => a.startsWith("--only="))?.split("=")[1];
const targets = only ? TARGETS.filter((t) => t.group === only) : TARGETS;
if (targets.length === 0) throw new Error(`No icon targets for --only=${only} (use web or android).`);

const browser = await chromium.launch();
const page = await browser.newPage();

for (const t of targets) {
  await page.setViewportSize({ width: t.size, height: t.size });
  await page.setContent(
    `<!doctype html><html><body style="margin:0;background:transparent">${markup(t)}</body></html>`,
    { waitUntil: "networkidle" },
  );
  const buffer = await page.screenshot({
    clip: { x: 0, y: 0, width: t.size, height: t.size },
    omitBackground: Boolean(t.transparent),
  });
  await writeFile(path.join(t.dir, t.file), buffer);
  console.log(`wrote ${path.relative(process.cwd(), path.join(t.dir, t.file))}  (${t.size}x${t.size})`);
}

await browser.close();
