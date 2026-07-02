import type { TaskStatus, TaskPriority } from './schema';

export type Task = {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  ownerId: string;
  assigneeId: string | null;
  createdAt: Date;
  updatedAt: Date;
};

// The server-set default status used by createTask. No status state-machine in Fase 1
// (any status→status allowed); add a canTransition guard only if the product later requires it (§11).
export const DEFAULT_STATUS: TaskStatus = 'TODO';
