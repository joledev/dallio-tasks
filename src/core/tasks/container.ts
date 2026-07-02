import type { TaskRepository } from './repository';
import { PrismaTaskRepository } from './prisma-repository';

// Composition root for the tasks transport. The ESLint layering boundary (guideline §1) bars
// src/app/** from importing any *prisma-repository module, so the concrete port implementations are
// instantiated here — the single wiring site inside core/ — and route handlers import these
// singletons. Not a factory/DI container (§11): plain instances, one per port. Inlining them into the
// routes would break the provable app→core boundary, which is why this module exists.
export const taskRepository: TaskRepository = new PrismaTaskRepository();

// assignTask composes the user port to validate assignee existence; the assign route wires this in.
// Re-export the users composition root rather than instantiate a second PrismaUserRepository (DRY).
export { userRepository } from '@/core/users/container';
