import type { Issue, IssueStatus } from "@/domain";
import { statusActions } from "@/selectors";
import { useStoreApi } from "@/store";
import { MenuItem, MenuLabel, MenuSeparator, Popover, TagPicker } from "@/ui";
import styles from "./RowMenu.module.css";

interface RowMenuProps {
  issue: Issue;
  onEditText: () => void;
  /** The host confirms before the soft delete. */
  onDelete: () => void;
}

/** Per-issue actions: the resolutions, edit, retag, delete. */
export function RowMenu({ issue, onEditText, onDelete }: RowMenuProps) {
  const store = useStoreApi();

  const setStatus = (status: IssueStatus, close: () => void) => {
    void store.setIssueStatus(issue.id, status);
    close();
  };

  return (
    <Popover triggerLabel="Issue actions" trigger={<span aria-hidden="true">⋯</span>}>
      {(close) => (
        <>
          {/* Status changes first: closing an issue is the most common action. */}
          {statusActions(issue.status).map((a) => (
            <MenuItem key={a.status} onClick={() => setStatus(a.status, close)}>
              {a.label}
            </MenuItem>
          ))}

          <MenuSeparator />
          <MenuItem
            onClick={() => {
              onEditText();
              close();
            }}
          >
            Edit text
          </MenuItem>

          <MenuSeparator />
          <MenuLabel>Tag</MenuLabel>
          <div className={styles.tagWrap}>
            <TagPicker
              value={issue.tag}
              onChange={(next) => {
                void store.setIssueTag(issue.id, next);
                close();
              }}
              allowClear
              size="sm"
            />
          </div>

          <MenuSeparator />
          <MenuItem
            tone="danger"
            onClick={() => {
              close();
              onDelete();
            }}
          >
            Delete
          </MenuItem>
        </>
      )}
    </Popover>
  );
}
