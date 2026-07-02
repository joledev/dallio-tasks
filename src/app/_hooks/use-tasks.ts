'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/app/_lib/api';
import { taskKeys, type TaskListFilters } from '@/app/_lib/query-keys';

// Reads the task list keyed by the *effective* filters (§0.3). `keepPreviousData` avoids an empty
// flash while paging or tweaking filters. Both views read the same key, so the toggle is a cache hit.
export function useTasks(effectiveFilters: TaskListFilters) {
  return useQuery({
    queryKey: taskKeys.list(effectiveFilters),
    queryFn: () => api.listTasks(effectiveFilters),
    placeholderData: keepPreviousData,
  });
}
