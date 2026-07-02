'use client';

import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { toast } from 'sonner';
import { api, ApiError } from '@/app/_lib/api';
import { taskKeys } from '@/app/_lib/query-keys';
import { ERROR_MESSAGE } from '@/app/_lib/errors';
import type { TaskDTO, Paginated } from '@/app/_lib/types';
import type { CreateTaskInput, UpdateTaskInput } from '@/core/tasks/schema';

type ListSnapshot = Array<[QueryKey, Paginated<TaskDTO> | undefined]>;
type OptimisticContext = { previous: ListSnapshot };

const errorMessage = (error: unknown): string =>
  error instanceof ApiError ? ERROR_MESSAGE[error.code] : ERROR_MESSAGE.INTERNAL;

// Shared optimistic machinery for the fast inline paths (status / priority / assign): cancel in-flight
// list queries, snapshot every cached page, patch the target item across all pages, and expose a
// rollback (§5). All list caches live under the `['tasks']` prefix.
export function useTaskMutations() {
  const queryClient = useQueryClient();

  const patchCachedTask = (id: string, partial: Partial<TaskDTO>) => {
    queryClient.setQueriesData<Paginated<TaskDTO>>({ queryKey: taskKeys.all }, (old) => {
      if (!old) return old;
      return { ...old, items: old.items.map((t) => (t.id === id ? { ...t, ...partial } : t)) };
    });
  };

  const beginOptimistic = async (
    id: string,
    partial: Partial<TaskDTO>,
  ): Promise<OptimisticContext> => {
    await queryClient.cancelQueries({ queryKey: taskKeys.all });
    const previous = queryClient.getQueriesData<Paginated<TaskDTO>>({ queryKey: taskKeys.all });
    patchCachedTask(id, partial);
    return { previous };
  };

  const rollback = (context: OptimisticContext | undefined) => {
    for (const [key, data] of context?.previous ?? []) queryClient.setQueryData(key, data);
  };

  const invalidateTasks = () => queryClient.invalidateQueries({ queryKey: taskKeys.all });

  // Create / delete: no optimistic step — mutate, then invalidate on success. Error toast is shared;
  // callers add their own success toast + dialog close.
  const create = useMutation<TaskDTO, ApiError, CreateTaskInput>({
    mutationFn: (body) => api.createTask(body),
    onSuccess: invalidateTasks,
    onError: (error) => toast.error(errorMessage(error)),
  });

  const remove = useMutation<null, ApiError, { id: string }>({
    mutationFn: ({ id }) => api.deleteTask(id),
    onSuccess: invalidateTasks,
    onError: (error) => toast.error(errorMessage(error)),
  });

  // Update covers both the edit form (title/description/status/priority) and the inline status/priority
  // selects. Optimistic so an inline status change re-buckets the board card instantly.
  const update = useMutation<
    TaskDTO,
    ApiError,
    { id: string; patch: UpdateTaskInput },
    OptimisticContext
  >({
    mutationFn: ({ id, patch }) => api.updateTask(id, patch),
    onMutate: ({ id, patch }) => beginOptimistic(id, patch as Partial<TaskDTO>),
    onError: (error, _vars, context) => {
      rollback(context);
      toast.error(errorMessage(error));
    },
    onSettled: invalidateTasks,
  });

  const assign = useMutation<
    TaskDTO,
    ApiError,
    { id: string; assigneeId: string | null },
    OptimisticContext
  >({
    mutationFn: ({ id, assigneeId }) => api.assignTask(id, { assigneeId }),
    onMutate: ({ id, assigneeId }) => beginOptimistic(id, { assigneeId }),
    onError: (error, _vars, context) => {
      rollback(context);
      toast.error(errorMessage(error));
    },
    onSettled: invalidateTasks,
  });

  return { create, update, remove, assign };
}
