import { z } from 'zod';
import { handle } from '@/app/api/_shared/respond';
import { resolveActingUserId } from '@/app/api/_shared/session';
import { err } from '@/core/shared/envelope';
import { assignTaskSchema } from '@/core/tasks/schema';
import { assignTask } from '@/core/tasks/use-cases';
import { taskRepository, userRepository } from '@/core/tasks/container';

const idSchema = z.uuid();

type Ctx = { params: Promise<{ id: string }> };

export async function POST(req: Request, { params }: Ctx) {
  return handle(async () => {
    const auth = resolveActingUserId();
    if (!auth.ok) return auth;
    const id = idSchema.safeParse((await params).id);
    if (!id.success) return err('VALIDATION_ERROR', 'Invalid id', id.error.flatten());
    const parsed = assignTaskSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return err('VALIDATION_ERROR', 'Invalid body', parsed.error.flatten());
    return assignTask(taskRepository, userRepository, auth.data, id.data, parsed.data);
  });
}
