import type { CSSProperties, MouseEvent } from "react";
import { Link } from "react-router-dom";
import { MonogramAvatar } from "./MonogramAvatar";
import styles from "./ProjectCard.module.css";

interface ProjectCardProps {
  name: string;
  to: string;
  /** Category accent, shown as a corner dot. Omit in category view (the bay edge carries it). */
  accent?: string | null;
  repoHost?: string | null;
  hostMachine?: string | null;
  /** Position in its grid — drives the page-load stagger. */
  index?: number;
  /** Stable name for the flat↔category view transition. */
  transitionName?: string;
  /** Paused project: dimmed, and says so (not by opacity alone). */
  inactive?: boolean;
  /** Right-click (or the context-menu key): project actions without opening it. */
  onContextMenu?: (event: MouseEvent<HTMLAnchorElement>) => void;
}

/** A monogram tile in the project grid. */
export function ProjectCard({
  name,
  to,
  accent,
  repoHost,
  hostMachine,
  index = 0,
  transitionName,
  inactive = false,
  onContextMenu,
}: ProjectCardProps) {
  const meta = [repoHost, hostMachine].filter(Boolean).join(" · ");
  const style: Record<string, string> = {
    "--enter-delay": `${Math.min(index, 12) * 18}ms`,
  };
  if (accent) style["--card-accent"] = accent;
  if (transitionName) style.viewTransitionName = transitionName;

  return (
    <Link
      to={to}
      className={styles.card}
      style={style as CSSProperties}
      data-inactive={inactive || undefined}
      onContextMenu={
        onContextMenu
          ? (e) => {
              e.preventDefault();
              onContextMenu(e);
            }
          : undefined
      }
    >
      {accent ? <span className={styles.dot} aria-hidden="true" /> : null}
      <MonogramAvatar name={name} size="lg" />
      <span className={styles.foot}>
        <span className={styles.name}>{name}</span>
        {inactive ? (
          <span className={styles.inactive}>inactive</span>
        ) : meta ? (
          <span className={styles.meta}>{meta}</span>
        ) : null}
      </span>
    </Link>
  );
}
