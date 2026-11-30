const n = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

/**
 * What a purge would remove, in words: "2 projects and 5 issues", "1 issue".
 * Shared by the web and Android Settings so the confirm and toast agree.
 * Issues deleted along with a project are counted with the issues.
 */
export function purgeCounts(projects: number, issues: number): string {
  const parts = [
    projects > 0 ? n(projects, "project", "projects") : null,
    issues > 0 || projects === 0 ? n(issues, "issue", "issues") : null,
  ].filter(Boolean);
  return parts.join(" and ");
}
