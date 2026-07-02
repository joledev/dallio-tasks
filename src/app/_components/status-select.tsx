'use client';

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { StatusEnum, type TaskStatus } from '@/core/tasks/schema';
import { useTaskMutations } from '@/app/_hooks/use-task-mutations';
import { cn } from '@/lib/utils';

const STATUS_LABEL: Record<TaskStatus, string> = {
  TODO: 'To do',
  IN_PROGRESS: 'In progress',
  DONE: 'Done',
};

// Bare inline Select wired to the shared `update` mutation (optimistic). Used in both table rows and
// board cards — the core status-change mechanism (§6.6). Presentation only.
export function StatusSelect({
  taskId,
  status,
  className,
}: {
  taskId: string;
  status: TaskStatus;
  className?: string;
}) {
  const { update } = useTaskMutations();

  return (
    <Select
      value={status}
      onValueChange={(value) =>
        update.mutate({ id: taskId, patch: { status: value as TaskStatus } })
      }
      disabled={update.isPending}
    >
      <SelectTrigger size="sm" className={cn('w-[140px]', className)} aria-label="Status">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {StatusEnum.options.map((value) => (
          <SelectItem key={value} value={value}>
            {STATUS_LABEL[value]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
