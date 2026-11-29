// An image shared into the app (Android share sheet → Hypomone) arrives as a
// deep link with the host `expo-sharing`. Send it to the share screen instead
// of letting the router try to match it as a route; leave every other link alone.
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    if (new URL(path).hostname === 'expo-sharing') return '/share';
  } catch {
    // Not an absolute URL (an in-app path) — pass it through.
  }
  return path;
}
