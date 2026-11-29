import { describe, expect, it } from "vitest";
import { statusActions } from "./status-actions";

const labels = (s: Parameters<typeof statusActions>[0]) => statusActions(s).map((a) => a.label);

describe("statusActions", () => {
  it("open: Mark done first, then Mark ongoing, then Dismiss", () => {
    expect(labels("open")).toEqual(["Mark done", "Mark ongoing", "Dismiss"]);
  });

  it("ongoing: can finish, drop, or go back to open", () => {
    expect(labels("ongoing")).toEqual(["Mark done", "Dismiss", "Back to open"]);
  });

  it("done: switch resolution, or reopen as ongoing or open", () => {
    expect(labels("done")).toEqual(["Mark ongoing again", "Dismiss instead", "Reopen"]);
  });

  it("dismissed: mirror of done", () => {
    expect(labels("dismissed")).toEqual(["Mark done instead", "Mark ongoing again", "Reopen"]);
  });

  it("never offers the status the issue already has", () => {
    for (const s of ["open", "ongoing", "done", "dismissed"] as const) {
      expect(statusActions(s).map((a) => a.status)).not.toContain(s);
    }
  });
});
