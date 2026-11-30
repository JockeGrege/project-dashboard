import { useCallback } from 'react';

import type { Project, ProjectLifecycle } from '@core/domain';
import { projectCount, type LifecycleAction } from '@core/selectors/lifecycle-actions';

import { useSnackbar } from '@/components/snackbar';
import { useStoreApi } from '@/data/store-provider';

const subject = (projects: readonly Project[]) =>
  projects.length === 1 ? projects[0]!.name : projectCount(projects.length);

/**
 * Lifecycle moves and deletes with an Undo snackbar. Mirrors the web's
 * src/app/use-project-lifecycle.ts so both apps word and undo things the same.
 */
export function useProjectLifecycle() {
  const store = useStoreApi();
  const show = useSnackbar();

  const move = useCallback(
    async (projects: readonly Project[], action: LifecycleAction) => {
      if (projects.length === 0) return;
      const before = new Map<ProjectLifecycle, string[]>();
      for (const p of projects) before.set(p.lifecycle, [...(before.get(p.lifecycle) ?? []), p.id]);
      await store.setProjectLifecycle(
        projects.map((p) => p.id),
        action.lifecycle,
      );
      show(`${action.done} ${subject(projects)}`, {
        action: {
          label: 'Undo',
          run: () => {
            for (const [lifecycle, ids] of before) void store.setProjectLifecycle(ids, lifecycle);
          },
        },
      });
    },
    [store, show],
  );

  const remove = useCallback(
    async (projects: readonly Project[]) => {
      if (projects.length === 0) return;
      const ids = projects.map((p) => p.id);
      await store.deleteProjects(ids);
      show(`Deleted ${subject(projects)}`, {
        action: { label: 'Undo', run: () => void store.restoreProjects(ids) },
      });
    },
    [store, show],
  );

  return { move, remove };
}
