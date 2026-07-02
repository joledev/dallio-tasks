import { z } from 'zod';
import { handle } from '@/app/api/_shared/respond';
import { resolveActingUserId } from '@/app/api/_shared/session';
import { err } from '@/core/shared/envelope';
import { updateTaskSchema } from '@/core/tasks/schema';
import { getTask, updateTask, deleteTask } from '@/core/tasks/use-cases';
import { taskRepository } from '@/core/tasks/container';

const idSchema = z.uuid();

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  return handle(async () => {
    const auth = resolveActingUserId();
    if (!auth.ok) return auth;
    const id = idSchema.safeParse((await params).id);
    if (!id.success) return err('VALIDATION_ERROR', 'Invalid id', id.error.flatten());
    return getTask(taskRepository, auth.data, id.data);
  });
}

export async function PATCH(req: Request, { params }: Ctx) {
  return handle(async () => {
    const auth = resolveActingUserId();
    if (!auth.ok) return auth;
    const id = idSchema.safeParse((await params).id);
    if (!id.success) return err('VALIDATION_ERROR', 'Invalid id', id.error.flatten());
    const parsed = updateTaskSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return err('VALIDATION_ERROR', 'Invalid body', parsed.error.flatten());
    return updateTask(taskRepository, auth.data, id.data, parsed.data);
  });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  return handle(async () => {
    const auth = resolveActingUserId();
    if (!auth.ok) return auth;
    const id = idSchema.safeParse((await params).id);
    if (!id.success) return err('VALIDATION_ERROR', 'Invalid id', id.error.flatten());
    return deleteTask(taskRepository, auth.data, id.data);
  });
}
