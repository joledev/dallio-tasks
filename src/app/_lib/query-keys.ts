import type { ListTasksQuery } from '@/core/tasks/schema';

// The effective REST query that both feeds `api.listTasks` and keys the cache. It is exactly the
// server's parsed `ListTasksQuery` shape (§4 DRY) — reusing it keeps client + server in lockstep.
export type TaskListFilters = ListTasksQuery;

// Keying the list by the *exact* filter object means every filter/sort/page combination is its own
// cache entry, so toggling Table <-> Board (same effective filters) is a cache hit.
export const taskKeys = {
  all: ['tasks'] as const,
  list: (f: TaskListFilters) => ['tasks', 'list', f] as const,
};

export const userKeys = {
  all: ['users'] as const,
};
