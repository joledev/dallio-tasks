import { handle } from '@/app/api/_shared/respond';
import { resolveActingUserId } from '@/app/api/_shared/session';
import { err } from '@/core/shared/envelope';
import { createTaskSchema, listTasksQuerySchema } from '@/core/tasks/schema';
import { createTask, listTasks } from '@/core/tasks/use-cases';
import { taskRepository } from '@/core/tasks/container';

export async function POST(req: Request) {
  return handle(async () => {
    const auth = resolveActingUserId();
    if (!auth.ok) return auth;
    const parsed = createTaskSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return err('VALIDATION_ERROR', 'Invalid body', parsed.error.flatten());
    return createTask(taskRepository, auth.data, parsed.data);
  }, 201);
}

export async function GET(req: Request) {
  return handle(async () => {
    const auth = resolveActingUserId();
    if (!auth.ok) return auth;
    const parsed = listTasksQuerySchema.safeParse(
      Object.fromEntries(new URL(req.url).searchParams),
    );
    if (!parsed.success) return err('VALIDATION_ERROR', 'Invalid query', parsed.error.flatten());
    return listTasks(taskRepository, auth.data, parsed.data);
  });
}
