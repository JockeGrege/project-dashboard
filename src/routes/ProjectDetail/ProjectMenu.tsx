import type { Project } from "@/domain";
import { lifecycleActions } from "@/selectors";
import { useProjectLifecycle } from "@/app/use-project-lifecycle";
import { MenuItem, MenuSeparator, Popover } from "@/ui";

interface ProjectMenuProps {
  project: Project;
  /** The host confirms, then deletes and leaves the page. */
  onDelete: () => void;
}

/** Project-level actions: pause, archive or restore, and delete. */
export function ProjectMenu({ project, onDelete }: ProjectMenuProps) {
  const { move } = useProjectLifecycle();

  return (
    <Popover
      triggerLabel="Project actions"
      trigger={<span aria-hidden="true">⋯</span>}
    >
      {(close) => (
        <>
          {lifecycleActions(project.lifecycle).map((a) => (
            <MenuItem
              key={a.lifecycle}
              onClick={() => {
                close();
                void move([project], a);
              }}
            >
              {a.label}
            </MenuItem>
          ))}
          <MenuSeparator />
          <MenuItem
            tone="danger"
            onClick={() => {
              close();
              onDelete();
            }}
          >
            Delete project…
          </MenuItem>
        </>
      )}
    </Popover>
  );
}
