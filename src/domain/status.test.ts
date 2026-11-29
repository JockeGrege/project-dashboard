import { describe, expect, it } from "vitest";
import { ISSUE_STATUSES, isUnresolved } from "./index";

describe("isUnresolved", () => {
  it("treats open and ongoing as unresolved, done and dismissed as resolved", () => {
    expect(ISSUE_STATUSES.filter(isUnresolved)).toEqual(["open", "ongoing"]);
  });

  it("lists ongoing between open and done", () => {
    expect(ISSUE_STATUSES).toEqual(["open", "ongoing", "done", "dismissed"]);
  });
});
