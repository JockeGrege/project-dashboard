import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RETRY_DELAYS_MS } from "@/uploads/image-retry";
import { RemoteImage } from "./RemoteImage";

const IBB = "https://i.ibb.co/AbCd123/screenshot.png";

/** Simulate the browser finishing a load with the given natural size. */
function loadAs(img: HTMLElement, width: number, height: number) {
  Object.defineProperty(img, "naturalWidth", { value: width, configurable: true });
  Object.defineProperty(img, "naturalHeight", { value: height, configurable: true });
  fireEvent.load(img);
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("RemoteImage", () => {
  it("hides imgbb's error card and fetches the image again", () => {
    render(<RemoteImage url={IBB} alt="shot" />);
    const first = screen.getByAltText("shot");
    loadAs(first, 180, 180);
    expect(first).toHaveAttribute("data-retrying");

    act(() => vi.advanceTimersByTime(RETRY_DELAYS_MS[0]));
    const second = screen.getByAltText("shot");
    expect(second).toHaveAttribute("src", `${IBB}?retry=1`);
    loadAs(second, 1080, 2316);
    expect(second).not.toHaveAttribute("data-retrying");
  });

  it("shows 'Image unavailable' with a Retry button once retries run out", () => {
    render(<RemoteImage url={IBB} alt="shot" retryButton />);
    for (const delay of RETRY_DELAYS_MS) {
      fireEvent.error(screen.getByAltText("shot"));
      act(() => vi.advanceTimersByTime(delay));
    }
    fireEvent.error(screen.getByAltText("shot"));

    expect(screen.getByRole("img", { name: "Image unavailable" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(screen.getByAltText("shot")).toHaveAttribute(
      "src",
      `${IBB}?retry=${RETRY_DELAYS_MS.length + 1}`,
    );
  });

  it("has no Retry button where it sits inside another button (thumbnails)", () => {
    render(<RemoteImage url={IBB} alt="shot" />);
    for (const delay of RETRY_DELAYS_MS) {
      fireEvent.error(screen.getByAltText("shot"));
      act(() => vi.advanceTimersByTime(delay));
    }
    fireEvent.error(screen.getByAltText("shot"));
    expect(screen.getByRole("img", { name: "Image unavailable" })).toBeInTheDocument();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
