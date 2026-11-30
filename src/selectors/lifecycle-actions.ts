import type { Project, ProjectLifecycle } from "@/domain";

export interface LifecycleAction {
  lifecycle: ProjectLifecycle;
  /** Menu label: what happens. */
  label: string;
  /** Confirmation, past tense: "Archived dashboard". */
  done: string;
}

/**
 * The lifecycle moves a project's menu offers, in display order, worded for
 * where the project is now. Shared so the web menu and the Android sheet (and
 * the select-mode bar) can't drift. Delete is separate: it isn't a lifecycle
 * stage and always sits last, behind a confirm.
 */
export function lifecycleActions(current: ProjectLifecycle): LifecycleAction[] {
  switch (current) {
    case "active":
      return [
        { lifecycle: "inactive", label: "Deactivate", done: "Deactivated" },
        { lifecycle: "archived", label: "Archive", done: "Archived" },
      ];
    case "inactive":
      return [
        { lifecycle: "active", label: "Reactivate", done: "Reactivated" },
        { lifecycle: "archived", label: "Archive", done: "Archived" },
      ];
    case "archived":
      return [{ lifecycle: "active", label: "Restore", done: "Restored" }];
  }
}

/** "1 project", "3 projects": for confirms and toasts about several at once. */
export const projectCount = (n: number): string =>
  `${n} ${n === 1 ? "project" : "projects"}`;

/**
 * The moves select mode offers for a set of projects, from what's in it:
 * Restore when they're all archived (the Archived tab); otherwise Deactivate
 * if any are active, Reactivate if any are inactive, and Archive. Moving a
 * project to the stage it's already in is harmless, so a mixed selection
 * just gets every move that changes something.
 */
export function bulkLifecycleActions(selected: readonly Pick<Project, "lifecycle">[]): LifecycleAction[] {
  if (selected.length === 0) return [];
  const has = (l: ProjectLifecycle) => selected.some((p) => p.lifecycle === l);
  if (!has("active") && !has("inactive")) {
    return [{ lifecycle: "active", label: "Restore", done: "Restored" }];
  }
  const out: LifecycleAction[] = [];
  if (has("active")) out.push({ lifecycle: "inactive", label: "Deactivate", done: "Deactivated" });
  if (has("inactive")) out.push({ lifecycle: "active", label: "Reactivate", done: "Reactivated" });
  out.push({ lifecycle: "archived", label: "Archive", done: "Archived" });
  return out;
}

/** Title of the delete confirm: the name for one project, a count for several. */
export function deleteProjectTitle(projects: readonly Pick<Project, "name">[]): string {
  return projects.length === 1
    ? `Delete “${projects[0]!.name}”?`
    : `Delete ${projectCount(projects.length)}?`;
}

/** Body of the delete-project confirm, shared by both apps. */
export function deleteProjectBody(issueCount: number, projectCount = 1): string {
  const one = projectCount === 1;
  const goes =
    issueCount === 0
      ? ""
      : `${one ? "Its" : "Their"} ${issueCount} ${issueCount === 1 ? "issue goes" : "issues go"} with ${one ? "it" : "them"}. `;
  return `${goes}You can undo right after. Purge in Settings removes ${one ? "it" : "them"} for good.`;
}
