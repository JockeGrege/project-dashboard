import { describe, expect, it } from "vitest";
import { isHostPlaceholder, retryDelayMs, retryUrl, RETRY_DELAYS_MS } from "./image-retry";

const IBB = "https://i.ibb.co/AbCd123/screenshot.png";

describe("isHostPlaceholder", () => {
  it("flags imgbb's 180×180 error card", () => {
    expect(isHostPlaceholder(IBB, 180, 180)).toBe(true);
  });

  it("still flags it on a retry URL", () => {
    expect(isHostPlaceholder(retryUrl(IBB, 2), 180, 180)).toBe(true);
  });

  it("does not flag real images from imgbb", () => {
    expect(isHostPlaceholder(IBB, 1080, 2316)).toBe(false);
    expect(isHostPlaceholder(IBB, 180, 181)).toBe(false);
  });

  it("does not flag 180×180 images from other hosts", () => {
    expect(isHostPlaceholder("https://example.com/a.png", 180, 180)).toBe(false);
    expect(isHostPlaceholder("blob:http://localhost/x", 180, 180)).toBe(false);
  });

  it("does not throw on a malformed URL", () => {
    expect(isHostPlaceholder("not a url", 180, 180)).toBe(false);
  });
});

describe("retryUrl", () => {
  it("returns the original URL for the first attempt", () => {
    expect(retryUrl(IBB, 0)).toBe(IBB);
  });

  it("adds a cache-busting parameter for later attempts", () => {
    expect(retryUrl(IBB, 1)).toBe(`${IBB}?retry=1`);
    expect(retryUrl(IBB, 3)).toBe(`${IBB}?retry=3`);
  });

  it("appends with & when the URL already has a query", () => {
    expect(retryUrl(`${IBB}?a=b`, 1)).toBe(`${IBB}?a=b&retry=1`);
  });
});

describe("retryDelayMs", () => {
  it("backs off after each failure, then gives up", () => {
    expect(RETRY_DELAYS_MS.map((_, i) => retryDelayMs(i))).toEqual([...RETRY_DELAYS_MS]);
    expect(retryDelayMs(RETRY_DELAYS_MS.length)).toBeNull();
  });

  it("waits longer each time", () => {
    for (let i = 1; i < RETRY_DELAYS_MS.length; i++) {
      expect(RETRY_DELAYS_MS[i]!).toBeGreaterThan(RETRY_DELAYS_MS[i - 1]!);
    }
  });
});
