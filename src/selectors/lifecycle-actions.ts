import type { ProjectLifecycle } from "@/domain";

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

/** Body of the delete-project confirm, shared by both apps. */
export function deleteProjectBody(issueCount: number): string {
  const goes =
    issueCount === 0
      ? ""
      : `Its ${issueCount} ${issueCount === 1 ? "issue goes" : "issues go"} with it. `;
  return `${goes}You can undo right after. Purge in Settings removes it for good.`;
}
