import type { TaskRepository } from './repository';
import { PrismaTaskRepository } from './prisma-repository';

// Composition root: the ESLint boundary bars src/app/** from importing *prisma-repository, so the port
// is instantiated here (the single wiring site in core/) and route handlers import this singleton.
export const taskRepository: TaskRepository = new PrismaTaskRepository();

// assignTask composes the user port to validate assignee existence; the assign route wires this in.
// Re-export the users composition root rather than instantiate a second PrismaUserRepository (DRY).
export { userRepository } from '@/core/users/container';
