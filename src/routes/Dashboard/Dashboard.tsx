import {
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type MouseEvent,
} from "react";
import type { Project, ProjectSort, ViewMode } from "@/domain";
import { useStore, useStoreApi } from "@/store";
import {
  groupByCategory,
  paginate,
  recentOpenIssues,
  issueTimeLabel,
  boardProjects,
  archivedProjects,
  bulkLifecycleActions,
  deleteProjectBody,
  deleteProjectTitle,
} from "@/selectors";
import { useProjectLifecycle } from "@/app/use-project-lifecycle";
import { useAccount } from "@/app/account-context";
import {
  ConfirmDialog,
  Eyebrow,
  IssueRow,
  NewProjectTile,
  Pager,
  ProjectCard,
  SegmentedToggle,
  SortMenu,
  Switch,
} from "@/ui";
import { ProjectContextMenu } from "./ProjectContextMenu";
import { BoardTabs, type BoardTab } from "./BoardTabs";
import { SelectBar } from "./SelectBar";
import styles from "./Dashboard.module.css";

const VIEW_SEGMENTS: ReadonlyArray<{ value: ViewMode; label: string }> = [
  { value: "flat", label: "flat" },
  { value: "category", label: "category" },
];

export function Dashboard() {
  const { projects, issues, categories, settings } = useStore();
  const store = useStoreApi();
  const now = Date.now();

  const [page, setPage] = useState(1);
  const [showResolved, setShowResolved] = useState(false);
  const [menu, setMenu] = useState<{
    project: Project;
    x: number;
    y: number;
  } | null>(null);
  const [toDelete, setToDelete] = useState<readonly Project[] | null>(null);
  const { move, remove } = useProjectLifecycle();
  const account = useAccount();
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(
    new Set(),
  );

  const selectProps = (p: Project) =>
    selecting
      ? { onSelect: () => toggle(p.id), selected: selectedIds.has(p.id) }
      : {};

  const openMenu = (project: Project) => (e: MouseEvent<HTMLAnchorElement>) => {
    // The context-menu key reports (0, 0): open under the card instead.
    if (e.clientX === 0 && e.clientY === 0) {
      const r = e.currentTarget.getBoundingClientRect();
      setMenu({ project, x: r.left + 12, y: r.top + r.height / 2 });
    } else {
      setMenu({ project, x: e.clientX, y: e.clientY });
    }
  };

  const accentByCategory = useMemo(
    () => new Map(categories.map((c) => [c.id, c.colour])),
    [categories],
  );

  const ordered = useMemo(
    () => boardProjects(projects, issues, settings.sortOrder, now),
    [projects, issues, settings.sortOrder, now],
  );

  const archived = useMemo(() => archivedProjects(projects), [projects]);
  const [tabPick, setTabPick] = useState<BoardTab>("board");
  // With nothing archived (the last one restored) there's only the board.
  const tab: BoardTab = archived.length > 0 ? tabPick : "board";
  const changeTab = (next: BoardTab) => {
    setTabPick(next);
    setSelectedIds(new Set());
  };

  // Select mode works on the current tab: every board project (all pages) or
  // every archived one. Ids that vanish (deleted elsewhere) just drop out.
  const pool = tab === "archived" ? archived : ordered;
  const selected = pool.filter((p) => selectedIds.has(p.id));
  const toggle = (id: string) =>
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const stopSelecting = () => {
    setSelecting(false);
    setSelectedIds(new Set());
  };

  // Escape leaves select mode (unless the delete confirm is up: it owns Escape).
  useEffect(() => {
    if (!selecting || toDelete) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") stopSelecting();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selecting, toDelete]);

  const feed = useMemo(
    () => recentOpenIssues(issues, projects, { includeResolved: showResolved }),
    [issues, projects, showResolved],
  );

  const setView = (viewMode: ViewMode) => {
    const apply = () => void store.updateSettings({ viewMode });
    const reduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    // View Transitions morph each card between the flat grid and its bay.
    // Unsupported browsers (and reduced-motion) just swap.
    if (!reduced && typeof document.startViewTransition === "function") {
      document.startViewTransition(apply);
    } else {
      apply();
    }
  };
  const setSort = (sortOrder: ProjectSort) => {
    setPage(1);
    void store.updateSettings({ sortOrder });
  };

  const flat = settings.viewMode === "flat";
  const { slice, pageCount, page: safePage } = paginate(
    ordered,
    settings.cardsPerPage,
    page,
  );
  const groups = groupByCategory(ordered, categories);

  return (
    <div className={styles.page}>
      <section className={styles.projects} aria-label="Projects">
        {selecting ? (
          <header className={styles.sectionHead} data-sticky="true">
            <SelectBar
              count={selected.length}
              total={pool.length}
              onSelectAll={() => setSelectedIds(new Set(pool.map((p) => p.id)))}
              onClear={() => setSelectedIds(new Set())}
              actions={bulkLifecycleActions(
                // Nothing picked yet: show what this tab offers, disabled.
                selected.length > 0
                  ? selected
                  : [{ lifecycle: tab === "archived" ? "archived" : "active" }],
              )}
              onMove={(a) => {
                void move(selected, a);
                stopSelecting();
              }}
              onDelete={() => setToDelete(selected)}
              onDone={stopSelecting}
            />
          </header>
        ) : (
          <header className={styles.sectionHead}>
            <BoardTabs
              value={tab}
              onChange={changeTab}
              archivedCount={archived.length}
            />
            <div className={styles.controls}>
              {/* View and sort belong to the board: on the Archived tab they're
                  hidden and inert but keep their space, so nothing jumps. */}
              <div
                className={styles.boardControls}
                data-hidden={tab === "archived" || undefined}
                inert={tab === "archived"}
              >
                <SegmentedToggle
                  segments={VIEW_SEGMENTS}
                  value={settings.viewMode}
                  onChange={setView}
                  label="Project view"
                />
                <SortMenu value={settings.sortOrder} onChange={setSort} />
              </div>
              {pool.length > 0 ? (
                <button
                  type="button"
                  className={styles.selectBtn}
                  onClick={() => setSelecting(true)}
                >
                  select
                </button>
              ) : null}
            </div>
          </header>
        )}

        {tab === "archived" ? (
          <div className={styles.archived}>
            <p className={styles.archivedNote}>
              Off the board and the feed, data kept.{" "}
              <span className={styles.pointerFine}>Right-click</span>
              <span className={styles.pointerCoarse}>Long-press</span> a project
              to restore or delete it.
            </p>
            <div className={styles.grid}>
              {archived.map((p, i) => (
                <ProjectCard
                  key={p.id}
                  name={p.name}
                  to={`/project/${p.id}`}
                  index={i}
                  accent={
                    p.categoryId
                      ? (accentByCategory.get(p.categoryId) ?? null)
                      : null
                  }
                  repoHost={hostLabel(p.repoUrl)}
                  hostMachine={p.hostMachine}
                  onContextMenu={openMenu(p)}
                  {...selectProps(p)}
                />
              ))}
            </div>
          </div>
        ) : ordered.length === 0 ? (
          <div className={styles.emptyProjects}>
            <p className={styles.empty}>
              {archived.length > 0
                ? "Every project is archived. Restore one from the Archived tab, or start a new one."
                : "No projects yet. Create one to start filing ideas."}
            </p>
            <div className={styles.grid}>
              <NewProjectTile />
            </div>
          </div>
        ) : flat ? (
          <>
            <div className={styles.grid}>
              {selecting ? null : <NewProjectTile />}
              {slice.map((p, i) => (
                <ProjectCard
                  key={p.id}
                  name={p.name}
                  to={`/project/${p.id}`}
                  index={i}
                  transitionName={`card-${p.id}`}
                  inactive={p.lifecycle === "inactive"}
                  onContextMenu={openMenu(p)}
                  {...selectProps(p)}
                  accent={
                    p.categoryId
                      ? (accentByCategory.get(p.categoryId) ?? null)
                      : null
                  }
                  repoHost={hostLabel(p.repoUrl)}
                  hostMachine={p.hostMachine}
                />
              ))}
            </div>
            {pageCount > 1 ? (
              <div className={styles.pagerRow}>
                <Pager
                  page={safePage}
                  pageCount={pageCount}
                  onChange={setPage}
                />
              </div>
            ) : null}
          </>
        ) : (
          <div className={styles.bays}>
            {selecting ? null : (
              <div className={styles.newTileRow}>
                <NewProjectTile />
              </div>
            )}
            {groups.map((group) => (
              <section
                key={group.key}
                className={styles.bay}
                aria-label={group.label}
                style={{ "--bay-accent": group.colour } as CSSProperties}
              >
                <span className={styles.bayTab}>{group.label}</span>
                {group.projects.length === 0 ? (
                  <p className={styles.bayEmpty}>No projects</p>
                ) : (
                  <div className={styles.grid}>
                    {group.projects.map((p, i) => (
                      <ProjectCard
                        key={p.id}
                        name={p.name}
                        to={`/project/${p.id}`}
                        index={i}
                        transitionName={`card-${p.id}`}
                        inactive={p.lifecycle === "inactive"}
                        onContextMenu={openMenu(p)}
                        {...selectProps(p)}
                        repoHost={hostLabel(p.repoUrl)}
                        hostMachine={p.hostMachine}
                      />
                    ))}
                  </div>
                )}
              </section>
            ))}
          </div>
        )}
      </section>

      <hr className={styles.divider} />

      <section className={styles.feed}>
        <header className={styles.sectionHead}>
          <Eyebrow>recent · open issues · all projects</Eyebrow>
          <Switch
            checked={showResolved}
            onChange={setShowResolved}
            label="show resolved"
          />
        </header>

        {feed.length === 0 ? (
          <p className={styles.empty}>
            {showResolved
              ? "No issues filed yet."
              : "Nothing open. Every idea you've filed is done or dismissed."}
          </p>
        ) : (
          <ul className={styles.rows}>
            {feed.map(({ issue, project }) => (
              <li key={issue.id}>
                <IssueRow
                  text={issue.text}
                  status={issue.status}
                  tag={issue.tag}
                  timeLabel={issueTimeLabel(issue.createdAt, now)}
                  projectName={project.name}
                  to={`/project/${project.id}?issue=${issue.id}`}
                  attachments={issue.attachments}
                />
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Same line as the Android board's footer. */}
      <footer className={styles.footer}>
        {account.email ?? "offline demo"} · v{__APP_VERSION__}
        {account.signOut ? (
          <>
            {" · "}
            <button type="button" className={styles.signOut} onClick={account.signOut}>
              sign out
            </button>
          </>
        ) : null}
      </footer>

      {menu ? (
        <ProjectContextMenu
          project={menu.project}
          x={menu.x}
          y={menu.y}
          onClose={() => setMenu(null)}
          onDelete={(project) => setToDelete([project])}
        />
      ) : null}

      {toDelete ? (
        <ConfirmDialog
          title={deleteProjectTitle(toDelete)}
          body={deleteProjectBody(
            issues.filter((i) => toDelete.some((p) => p.id === i.projectId))
              .length,
            toDelete.length,
          )}
          confirmLabel={
            toDelete.length === 1
              ? "Delete project"
              : `Delete ${toDelete.length}`
          }
          tone="danger"
          onCancel={() => setToDelete(null)}
          onConfirm={() => {
            const targets = toDelete;
            setToDelete(null);
            if (selecting) stopSelecting();
            void remove(targets);
          }}
        />
      ) : null}
    </div>
  );
}

function hostLabel(repoUrl: string | null): string | null {
  if (!repoUrl) return null;
  try {
    return new URL(repoUrl).hostname.replace(/^www\./, "");
  } catch {
    return null;
  }
}
