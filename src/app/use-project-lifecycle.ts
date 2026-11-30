import { useCallback } from "react";
import type { Project, ProjectLifecycle } from "@/domain";
import { projectCount, type LifecycleAction } from "@/selectors";
import { useStoreApi } from "@/store";
import { useToast } from "./toast-context";

const subject = (projects: readonly Project[]) =>
  projects.length === 1 ? projects[0]!.name : projectCount(projects.length);

/**
 * Lifecycle moves and deletes for one or many projects, each confirmed with a
 * toast that offers Undo. Shared by the project page and select mode so the
 * wording and the undo behave the same everywhere.
 */
export function useProjectLifecycle() {
  const store = useStoreApi();
  const toast = useToast();

  const move = useCallback(
    async (projects: readonly Project[], action: LifecycleAction) => {
      if (projects.length === 0) return;
      // Undo puts each project back where it was (they may have differed).
      const before = new Map<ProjectLifecycle, string[]>();
      for (const p of projects) {
        before.set(p.lifecycle, [...(before.get(p.lifecycle) ?? []), p.id]);
      }
      await store.setProjectLifecycle(
        projects.map((p) => p.id),
        action.lifecycle,
      );
      toast(`${action.done} ${subject(projects)}`, {
        action: {
          label: "Undo",
          run: () => {
            for (const [lifecycle, ids] of before) {
              void store.setProjectLifecycle(ids, lifecycle);
            }
          },
        },
      });
    },
    [store, toast],
  );

  const remove = useCallback(
    async (projects: readonly Project[]) => {
      if (projects.length === 0) return;
      const ids = projects.map((p) => p.id);
      await store.deleteProjects(ids);
      toast(`Deleted ${subject(projects)}`, {
        action: { label: "Undo", run: () => void store.restoreProjects(ids) },
      });
    },
    [store, toast],
  );

  return { move, remove };
}
