import { isUnresolved, type IssueStatus } from "@/domain";

export interface StatusAction {
  status: IssueStatus;
  label: string;
}

/**
 * The status changes an issue's menu offers, in display order, with labels
 * that read right for where the issue is now. Shared so the web menu and the
 * Android sheet can't drift. Order: Mark done leads, Mark ongoing sits
 * between it and Dismiss, going back (to open) comes last.
 */
export function statusActions(current: IssueStatus): StatusAction[] {
  const unresolved = isUnresolved(current);
  const out: StatusAction[] = [];
  if (current !== "done") out.push({ status: "done", label: unresolved ? "Mark done" : "Mark done instead" });
  if (current !== "ongoing") out.push({ status: "ongoing", label: unresolved ? "Mark ongoing" : "Mark ongoing again" });
  if (current !== "dismissed") out.push({ status: "dismissed", label: unresolved ? "Dismiss" : "Dismiss instead" });
  if (current !== "open") out.push({ status: "open", label: current === "ongoing" ? "Back to open" : "Reopen" });
  return out;
}
