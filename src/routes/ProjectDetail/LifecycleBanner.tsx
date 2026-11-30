import type { Project } from "@/domain";
import { lifecycleActions } from "@/selectors";
import { useProjectLifecycle } from "@/app/use-project-lifecycle";
import styles from "./LifecycleBanner.module.css";

const COPY = {
  inactive: {
    title: "Inactive",
    body: "Dimmed and sorted last on the board. Its issues still show in the feed.",
  },
  archived: {
    title: "Archived",
    body: "Off the board and the recent feed. You can still find it in search.",
  },
} as const;

/** Says why a paused or archived project looks different, with the way back. */
export function LifecycleBanner({ project }: { project: Project }) {
  const { move } = useProjectLifecycle();
  if (project.lifecycle === "active") return null;
  const copy = COPY[project.lifecycle];
  // The first action is always the way back to active.
  const back = lifecycleActions(project.lifecycle)[0]!;

  return (
    <div className={styles.banner} data-lifecycle={project.lifecycle}>
      <p className={styles.text}>
        <span className={styles.title}>{copy.title}</span>
        <span className={styles.body}>{copy.body}</span>
      </p>
      <button
        type="button"
        className={styles.button}
        onClick={() => void move([project], back)}
      >
        {back.label}
      </button>
    </div>
  );
}
