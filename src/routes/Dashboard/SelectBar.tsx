import type { LifecycleAction } from "@/selectors";
import styles from "./SelectBar.module.css";

interface SelectBarProps {
  count: number;
  /** How many projects "Select all" would pick (everything on this tab). */
  total: number;
  onSelectAll: () => void;
  onClear: () => void;
  actions: readonly LifecycleAction[];
  onMove: (action: LifecycleAction) => void;
  onDelete: () => void;
  onDone: () => void;
}

/** Select mode's head: what's picked, pick all, and what to do with them. */
export function SelectBar({
  count,
  total,
  onSelectAll,
  onClear,
  actions,
  onMove,
  onDelete,
  onDone,
}: SelectBarProps) {
  const none = count === 0;
  return (
    <div className={styles.bar} role="toolbar" aria-label="Selected projects">
      <div className={styles.status}>
        <span className={styles.count} aria-live="polite">
          {none ? "Select projects" : `${count} selected`}
        </span>
        {count < total ? (
          <button type="button" className={styles.link} onClick={onSelectAll}>
            Select all {total}
          </button>
        ) : (
          <button type="button" className={styles.link} onClick={onClear}>
            Clear
          </button>
        )}
      </div>
      <div className={styles.actions}>
        {actions.map((a) => (
          <button
            key={a.label}
            type="button"
            className={styles.action}
            disabled={none}
            onClick={() => onMove(a)}
          >
            {a.label}
          </button>
        ))}
        <button
          type="button"
          className={styles.action}
          data-tone="danger"
          disabled={none}
          onClick={onDelete}
        >
          Delete…
        </button>
        <button type="button" className={styles.done} onClick={onDone}>
          Done
        </button>
      </div>
    </div>
  );
}
