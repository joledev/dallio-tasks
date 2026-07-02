import { ok, err, type Result } from '@/core/shared/envelope';
import { paginate, pageOffset, type Paginated } from '@/core/shared/pagination';
import type { UserRepository } from '@/core/users/repository';
import type { TaskRepository } from './repository';
import type { Task } from './task';
import { DEFAULT_STATUS } from './task';
import type { CreateTaskInput, UpdateTaskInput, AssignTaskInput, ListTasksQuery } from './schema';

export async function createTask(
  repo: TaskRepository,
  actingUserId: string,
  input: CreateTaskInput,
): Promise<Result<Task>> {
  const task = await repo.create({
    title: input.title,
    description: input.description ?? null,
    status: DEFAULT_STATUS, // server-set, never from the client
    priority: input.priority,
    ownerId: actingUserId, // derived identity, never from the body
    assigneeId: null, // created unassigned
  });
  return ok(task);
}

export async function getTask(
  repo: TaskRepository,
  actingUserId: string,
  id: string,
): Promise<Result<Task>> {
  const task = await repo.get(id, actingUserId);
  return task ? ok(task) : err('NOT_FOUND', 'Task not found');
}

export async function listTasks(
  repo: TaskRepository,
  actingUserId: string,
  query: ListTasksQuery,
): Promise<Result<Paginated<Task>>> {
  const { items, total } = await repo.list({
    filter: {
      ownerId: actingUserId,
      status: query.status,
      priority: query.priority,
      assigneeId: query.assigneeId,
      q: query.q,
    },
    sort: query.sort,
    dir: query.dir,
    offset: pageOffset(query.page, query.size),
    limit: query.size,
  });
  return ok(paginate(items, total, query.page, query.size));
}

export async function updateTask(
  repo: TaskRepository,
  actingUserId: string,
  id: string,
  input: UpdateTaskInput,
): Promise<Result<Task>> {
  const task = await repo.update(id, actingUserId, input);
  return task ? ok(task) : err('NOT_FOUND', 'Task not found');
}

export async function deleteTask(
  repo: TaskRepository,
  actingUserId: string,
  id: string,
): Promise<Result<null>> {
  const removed = await repo.delete(id, actingUserId);
  return removed ? ok(null) : err('NOT_FOUND', 'Task not found');
}

// The one "rich" use-case: composes 2 repos + real branching (guideline §1).
export async function assignTask(
  taskRepo: TaskRepository,
  userRepo: UserRepository,
  actingUserId: string,
  id: string,
  input: AssignTaskInput,
): Promise<Result<Task>> {
  // Owner-scoped update FIRST: a non-owned/absent task returns NOT_FOUND before any assignee probe,
  // so there is no user-enumeration oracle for callers who don't own the task (LOW-1). update() also
  // enforces the ownerId scope (§5 IDOR). We validate the assignee only after ownership is confirmed.
  if (input.assigneeId !== null) {
    const owned = await taskRepo.get(id, actingUserId);
    if (!owned) return err('NOT_FOUND', 'Task not found');
    const assignee = await userRepo.getById(input.assigneeId);
    if (!assignee) return err('VALIDATION_ERROR', 'Assignee does not exist');
  }
  const task = await taskRepo.update(id, actingUserId, { assigneeId: input.assigneeId });
  return task ? ok(task) : err('NOT_FOUND', 'Task not found'); // owner scope enforced in update()
}
