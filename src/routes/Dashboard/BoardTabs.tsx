import styles from "./BoardTabs.module.css";

export type BoardTab = "board" | "archived";

interface BoardTabsProps {
  value: BoardTab;
  onChange: (tab: BoardTab) => void;
  archivedCount: number;
}

/**
 * The board's section label, doubling as tabs: "projects", and "archived N"
 * only while something is archived. Styled as the eyebrow it replaces, so
 * it stays quiet until you need it.
 */
export function BoardTabs({ value, onChange, archivedCount }: BoardTabsProps) {
  if (archivedCount === 0) {
    return <p className={styles.tab} data-only="true">projects</p>;
  }
  return (
    <div className={styles.tabs} role="tablist" aria-label="Projects">
      <button
        type="button"
        role="tab"
        aria-selected={value === "board"}
        className={styles.tab}
        onClick={() => onChange("board")}
      >
        projects
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={value === "archived"}
        className={styles.tab}
        onClick={() => onChange("archived")}
      >
        archived <span className={styles.count}>{archivedCount}</span>
      </button>
    </div>
  );
}
