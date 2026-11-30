import type { Issue, Project } from "@/domain";

/**
 * Order for the "add an issue" project picker: the projects you most recently
 * added an issue to come first (newest issue `createdAt` per project, any
 * status — adding is what "used" means here, not resolving). Projects never
 * added to follow, A→Z. Derived from the data rather than stored per device,
 * so the web and Android pickers agree. Pure; `issues` is the live list.
 * Archived projects are left out: you restore one before filing into it from
 * a picker (its own page still has a composer).
 */
export function projectsByRecentUse(
  projects: readonly Project[],
  issues: readonly Issue[],
): Project[] {
  const lastAdded = new Map<string, number>();
  for (const issue of issues) {
    const current = lastAdded.get(issue.projectId);
    if (current === undefined || issue.createdAt > current) {
      lastAdded.set(issue.projectId, issue.createdAt);
    }
  }
  const byName = (a: Project, b: Project) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" });

  return projects.filter((p) => p.lifecycle !== "archived").sort((a, b) => {
    const av = lastAdded.get(a.id);
    const bv = lastAdded.get(b.id);
    if (av !== undefined && bv !== undefined) return bv - av || byName(a, b);
    if (av !== undefined) return -1;
    if (bv !== undefined) return 1;
    return byName(a, b);
  });
}
