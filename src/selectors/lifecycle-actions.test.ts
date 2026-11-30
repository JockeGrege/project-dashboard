import { describe, expect, it } from "vitest";
import { deleteProjectBody, lifecycleActions, projectCount } from "./lifecycle-actions";

const labels = (l: Parameters<typeof lifecycleActions>[0]) =>
  lifecycleActions(l).map((a) => `${a.label}→${a.lifecycle}`);

describe("lifecycleActions", () => {
  it("offers pausing first, then archiving, for an active project", () => {
    expect(labels("active")).toEqual(["Deactivate→inactive", "Archive→archived"]);
  });

  it("offers Reactivate and Archive for an inactive project", () => {
    expect(labels("inactive")).toEqual(["Reactivate→active", "Archive→archived"]);
  });

  it("offers only Restore (back to active) for an archived project", () => {
    expect(labels("archived")).toEqual(["Restore→active"]);
  });

  it("never offers the stage the project is already in", () => {
    for (const l of ["active", "inactive", "archived"] as const) {
      expect(lifecycleActions(l).some((a) => a.lifecycle === l)).toBe(false);
    }
  });
});

describe("projectCount", () => {
  it("pluralises", () => {
    expect(projectCount(1)).toBe("1 project");
    expect(projectCount(3)).toBe("3 projects");
  });
});

describe("deleteProjectBody", () => {
  it("says how many issues go with the project, if any", () => {
    expect(deleteProjectBody(0)).toBe("You can undo right after. Purge in Settings removes it for good.");
    expect(deleteProjectBody(1)).toMatch(/^Its 1 issue goes with it\. /);
    expect(deleteProjectBody(4)).toMatch(/^Its 4 issues go with it\. /);
  });
});
