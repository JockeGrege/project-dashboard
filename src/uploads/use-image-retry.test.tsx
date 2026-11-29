import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RETRY_DELAYS_MS } from "./image-retry";
import { useImageRetry } from "./use-image-retry";

const IBB = "https://i.ibb.co/AbCd123/screenshot.png";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("useImageRetry", () => {
  it("serves the stored URL and stays quiet when the image loads", () => {
    const { result } = renderHook(() => useImageRetry(IBB));
    expect(result.current.src).toBe(IBB);
    act(() => result.current.onLoad(1080, 2316));
    act(() => vi.advanceTimersByTime(60_000));
    expect(result.current.src).toBe(IBB);
    expect(result.current.failed).toBe(false);
  });

  it("retries with a fresh URL after the host's placeholder loads", () => {
    const { result } = renderHook(() => useImageRetry(IBB));
    act(() => result.current.onLoad(180, 180));
    expect(result.current.src).toBe(IBB); // waits before retrying
    expect(result.current.retrying).toBe(true); // so the card can be hidden
    act(() => vi.advanceTimersByTime(RETRY_DELAYS_MS[0]));
    expect(result.current.src).toBe(`${IBB}?retry=1`);
    expect(result.current.retrying).toBe(false);
    act(() => result.current.onLoad(1080, 2316));
    expect(result.current.failed).toBe(false);
  });

  it("retries after a network/HTTP error too", () => {
    const { result } = renderHook(() => useImageRetry(IBB));
    act(() => result.current.onError());
    act(() => vi.advanceTimersByTime(RETRY_DELAYS_MS[0]));
    expect(result.current.src).toBe(`${IBB}?retry=1`);
  });

  it("gives up after the last retry and can be retried by hand", () => {
    const { result } = renderHook(() => useImageRetry(IBB));
    for (const delay of RETRY_DELAYS_MS) {
      act(() => result.current.onError());
      act(() => vi.advanceTimersByTime(delay));
    }
    act(() => result.current.onError());
    expect(result.current.failed).toBe(true);

    act(() => result.current.retry());
    expect(result.current.failed).toBe(false);
    expect(result.current.src).toBe(`${IBB}?retry=${RETRY_DELAYS_MS.length + 1}`);
  });

  it("ignores reports for a URL it has already moved past", () => {
    const { result } = renderHook(() => useImageRetry(IBB));
    act(() => result.current.onError());
    act(() => result.current.onError()); // duplicate event for the same attempt
    act(() => vi.advanceTimersByTime(RETRY_DELAYS_MS[0]));
    expect(result.current.src).toBe(`${IBB}?retry=1`);
  });

  it("starts over when given a different image", () => {
    const { result, rerender } = renderHook(({ url }) => useImageRetry(url), {
      initialProps: { url: IBB },
    });
    act(() => result.current.onError());
    rerender({ url: "https://i.ibb.co/Other/b.png" });
    act(() => vi.advanceTimersByTime(60_000));
    expect(result.current.src).toBe("https://i.ibb.co/Other/b.png");
  });

  it("cancels a pending retry on unmount", () => {
    const { result, unmount } = renderHook(() => useImageRetry(IBB));
    act(() => result.current.onError());
    unmount();
    expect(() => vi.advanceTimersByTime(60_000)).not.toThrow();
  });
});
