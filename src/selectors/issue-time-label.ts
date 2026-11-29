import { relativeTime } from "./relative-time";

// Fixed English names rather than Intl/toLocaleString: browsers and the
// Android JS engine (Hermes) format dates differently, and both apps must
// print exactly the same label.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

const pad = (n: number) => String(n).padStart(2, "0");

// The one Date use in selectors: it converts a timestamp the caller passed
// into local calendar fields. It never reads the clock (`now` stays a
// parameter), so the purity rule's intent holds.
// eslint-disable-next-line no-restricted-globals
const local = (epochMs: number) => new Date(epochMs);

/**
 * `27 Nov 14:05` in the device's local time; `2 Mar 2025 09:00` when the
 * timestamp is from a different year than `now`. Pure: the caller passes `now`.
 */
export function dateTimeLabel(epochMs: number, now: number): string {
  const d = local(epochMs);
  const year = d.getFullYear() === local(now).getFullYear() ? "" : ` ${d.getFullYear()}`;
  return `${d.getDate()} ${MONTHS[d.getMonth()]}${year} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** What an issue shows as its timestamp on both apps: `2d · 27 Nov 14:05`. */
export function issueTimeLabel(epochMs: number, now: number): string {
  return `${relativeTime(epochMs, now)} · ${dateTimeLabel(epochMs, now)}`;
}
