import { describe, expect, it } from "vitest";
import { purgeCounts } from "./purge-copy";

describe("purgeCounts", () => {
  it("names both when both are waiting", () => {
    expect(purgeCounts(2, 5)).toBe("2 projects and 5 issues");
    expect(purgeCounts(1, 1)).toBe("1 project and 1 issue");
  });

  it("leaves out projects when there are none", () => {
    expect(purgeCounts(0, 3)).toBe("3 issues");
    expect(purgeCounts(0, 0)).toBe("0 issues");
  });

  it("leaves out issues when only projects are waiting", () => {
    expect(purgeCounts(4, 0)).toBe("4 projects");
  });
});
