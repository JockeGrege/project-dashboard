import { isUnresolved, type Issue, type Project, type ProjectSort } from "@/domain";

/**
 * Order the project grid. Pure — `issues` is the live (tombstone-free) list and
 * `now` is passed in, though only the `activity` mode is time-adjacent.
 *
 *  - `name`     — case-insensitive A→Z.
 *  - `added`    — newest project first.
 *  - `activity` — most recently touched OPEN issue first. Done and dismissed
 *                 issues are ignored on purpose: a project where everything is
 *                 resolved is not "active", and counting resolved issues would
 *                 push finished projects to the top of a view meant to show
 *                 what's live. Projects with no open issues sort last, then A→Z.
 *
 * In every mode, inactive (paused) projects come after all the others, in the
 * same order among themselves. Archived projects aren't filtered here — use
 * `boardProjects` for the board.
 */
export function sortProjects(
  projects: readonly Project[],
  issues: readonly Issue[],
  mode: ProjectSort,
  _now: number,
): Project[] {
  const sorted = sortByMode(projects, issues, mode);
  return [
    ...sorted.filter((p) => p.lifecycle !== "inactive"),
    ...sorted.filter((p) => p.lifecycle === "inactive"),
  ];
}

/** The project grid: everything but archived projects, ordered by `sortProjects`. */
export function boardProjects(
  projects: readonly Project[],
  issues: readonly Issue[],
  mode: ProjectSort,
  now: number,
): Project[] {
  return sortProjects(
    projects.filter((p) => p.lifecycle !== "archived"),
    issues,
    mode,
    now,
  );
}

/** The Archived list, A→Z. */
export function archivedProjects(projects: readonly Project[]): Project[] {
  return projects.filter((p) => p.lifecycle === "archived").sort(byName);
}

const byName = (a: Project, b: Project) =>
  a.name.localeCompare(b.name, undefined, { sensitivity: "base" });

function sortByMode(
  projects: readonly Project[],
  issues: readonly Issue[],
  mode: ProjectSort,
): Project[] {
  if (mode === "name") {
    return [...projects].sort(byName);
  }

  if (mode === "added") {
    return [...projects].sort((a, b) => b.createdAt - a.createdAt || byName(a, b));
  }

  const activity = lastOpenActivityByProject(issues);
  return [...projects].sort((a, b) => {
    const av = activity.get(a.id) ?? Number.NEGATIVE_INFINITY;
    const bv = activity.get(b.id) ?? Number.NEGATIVE_INFINITY;
    return bv - av || byName(a, b);
  });
}

function lastOpenActivityByProject(
  issues: readonly Issue[],
): Map<string, number> {
  const out = new Map<string, number>();
  for (const issue of issues) {
    if (!isUnresolved(issue.status)) continue;
    const stamp = Math.max(issue.createdAt, issue.updatedAt);
    const current = out.get(issue.projectId);
    if (current === undefined || stamp > current) {
      out.set(issue.projectId, stamp);
    }
  }
  return out;
}
