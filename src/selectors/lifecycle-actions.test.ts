import { describe, expect, it } from "vitest";
import {
  bulkLifecycleActions,
  deleteProjectBody,
  deleteProjectTitle,
  lifecycleActions,
  projectCount,
} from "./lifecycle-actions";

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

describe("bulkLifecycleActions", () => {
  const p = (lifecycle: "active" | "inactive" | "archived") => ({ lifecycle });
  const labels = (ps: ReturnType<typeof p>[]) => bulkLifecycleActions(ps).map((a) => a.label);

  it("offers nothing for an empty selection", () => {
    expect(labels([])).toEqual([]);
  });

  it("offers Deactivate and Archive for active projects", () => {
    expect(labels([p("active"), p("active")])).toEqual(["Deactivate", "Archive"]);
  });

  it("offers Reactivate and Archive for inactive projects", () => {
    expect(labels([p("inactive")])).toEqual(["Reactivate", "Archive"]);
  });

  it("offers every move that changes something for a mixed selection", () => {
    expect(labels([p("active"), p("inactive")])).toEqual(["Deactivate", "Reactivate", "Archive"]);
  });

  it("offers only Restore when everything selected is archived", () => {
    expect(labels([p("archived"), p("archived")])).toEqual(["Restore"]);
    expect(bulkLifecycleActions([p("archived")])[0]!.lifecycle).toBe("active");
  });
});

describe("deleteProjectTitle / deleteProjectBody for several", () => {
  it("names one project, counts several", () => {
    expect(deleteProjectTitle([{ name: "core" }])).toBe("Delete “core”?");
    expect(deleteProjectTitle([{ name: "a" }, { name: "b" }])).toBe("Delete 2 projects?");
  });

  it("words the body for several projects", () => {
    expect(deleteProjectBody(5, 2)).toBe(
      "Their 5 issues go with them. You can undo right after. Purge in Settings removes them for good.",
    );
    expect(deleteProjectBody(0, 3)).toBe("You can undo right after. Purge in Settings removes them for good.");
  });
});
