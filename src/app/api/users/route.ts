import { handle } from '@/app/api/_shared/respond';
import { resolveActingUserId } from '@/app/api/_shared/session';
import { err } from '@/core/shared/envelope';
import { createUserSchema, listUsersQuerySchema } from '@/core/users/schema';
import { createUser, listUsers } from '@/core/users/use-cases';
import { userRepository } from '@/core/users/container';

export async function POST(req: Request) {
  return handle(async () => {
    const auth = resolveActingUserId();
    if (!auth.ok) return auth;
    const parsed = createUserSchema.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return err('VALIDATION_ERROR', 'Invalid body', parsed.error.flatten());
    return createUser(userRepository, parsed.data);
  }, 201);
}

export async function GET(req: Request) {
  return handle(async () => {
    const auth = resolveActingUserId();
    if (!auth.ok) return auth;
    const parsed = listUsersQuerySchema.safeParse(
      Object.fromEntries(new URL(req.url).searchParams),
    );
    if (!parsed.success) return err('VALIDATION_ERROR', 'Invalid query', parsed.error.flatten());
    return listUsers(userRepository, parsed.data);
  });
}
