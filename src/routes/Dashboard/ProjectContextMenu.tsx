import type { Project } from "@/domain";
import { lifecycleActions } from "@/selectors";
import { useProjectLifecycle } from "@/app/use-project-lifecycle";
import { ContextMenu, MenuItem, MenuSeparator } from "@/ui";

interface ProjectContextMenuProps {
  project: Project;
  x: number;
  y: number;
  onClose: () => void;
  /** The host confirms, then deletes. */
  onDelete: (project: Project) => void;
}

/** Right-click on a card: the project page's ⋯ menu, without opening the project. */
export function ProjectContextMenu({ project, x, y, onClose, onDelete }: ProjectContextMenuProps) {
  const { move } = useProjectLifecycle();
  return (
    <ContextMenu x={x} y={y} label={`${project.name} actions`} onClose={onClose}>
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
              onDelete(project);
            }}
          >
            Delete project…
          </MenuItem>
        </>
      )}
    </ContextMenu>
  );
}
