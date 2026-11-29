import { useCallback, useEffect, useRef, useState } from "react";
import { isHostPlaceholder, retryDelayMs, retryUrl } from "./image-retry";

export interface ImageRetry {
  /** The URL to render right now (the stored one, or a cache-busting retry). */
  src: string;
  /** A retry is scheduled; hide whatever loaded (it was the host's error card). */
  retrying: boolean;
  /** All automatic retries failed; show an "unavailable" state with `retry`. */
  failed: boolean;
  /** Call with the loaded image's natural size. */
  onLoad: (width: number, height: number) => void;
  /** Call when the image fails to load at all. */
  onError: () => void;
  /** Try again by hand after giving up. */
  retry: () => void;
}

/**
 * Loads an attachment image, retrying with back-off when the host fails or
 * serves its placeholder. Plain React (no DOM), so the web `<img>` and the
 * Android `expo-image` both drive it through `onLoad`/`onError`.
 */
export function useImageRetry(url: string): ImageRetry {
  const fresh = { url, attempt: 0, retrying: false, failed: false };
  const [state, setState] = useState(fresh);
  // A new image starts over. Adjusting state during render is React's
  // recommended way to reset on a prop change (no extra effect pass).
  const current = state.url === url ? state : fresh;
  if (current !== state) setState(current);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Set once a failure has been reported for the current attempt, so a
  // duplicate load/error event can't schedule a second retry.
  const reported = useRef(false);

  useEffect(() => {
    reported.current = false;
    return () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
    };
  }, [current.url, current.attempt]);

  const fail = useCallback(() => {
    if (reported.current) return;
    reported.current = true;
    const delay = retryDelayMs(current.attempt);
    if (delay === null) {
      setState({ ...current, retrying: false, failed: true });
      return;
    }
    setState({ ...current, retrying: true });
    timer.current = setTimeout(() => {
      setState({ url: current.url, attempt: current.attempt + 1, retrying: false, failed: false });
    }, delay);
  }, [current]);

  const src = retryUrl(current.url, current.attempt);

  const onLoad = useCallback(
    (width: number, height: number) => {
      if (isHostPlaceholder(src, width, height)) fail();
    },
    [src, fail],
  );

  const retry = useCallback(() => {
    setState({ url: current.url, attempt: current.attempt + 1, retrying: false, failed: false });
  }, [current]);

  return { src, retrying: current.retrying, failed: current.failed, onLoad, onError: fail, retry };
}
