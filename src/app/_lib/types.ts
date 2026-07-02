import type { TaskStatus, TaskPriority } from '@/core/tasks/schema';

// JSON-serialized wire shapes: over HTTP a `Date` is an ISO `string`, so we do NOT reuse the
// domain `Task`/`PublicUser` types directly (§4 of the spec). The enums are plain string unions
// and safe to reuse from the shared schema (zero server imports).

export type TaskDTO = {
  id: string;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  ownerId: string;
  assigneeId: string | null;
  createdAt: string; // ISO string (JSON)
  updatedAt: string; // ISO string (JSON)
};

export type UserDTO = {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

export type Paginated<T> = { items: T[]; page: number; size: number; total: number };

export type { TaskStatus, TaskPriority };
