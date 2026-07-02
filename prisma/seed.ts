import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Fixed owner id so SEED_OWNER_ID stays stable across re-seeds (idempotent single-owner seed).
// Keep in sync with SEED_OWNER_ID in .env / .env.example.
const OWNER_ID = process.env.SEED_OWNER_ID ?? '00000000-0000-4000-8000-000000000001';

async function main() {
  // The single owner (actingUserId until the auth bonus).
  const owner = await prisma.user.upsert({
    where: { id: OWNER_ID },
    update: { name: 'Owner', email: 'owner@dallio.local' },
    create: { id: OWNER_ID, email: 'owner@dallio.local', name: 'Owner' },
  });

  // A couple of demo users the owner can assign tasks to.
  const demoUsers = [
    { email: 'ada@dallio.local', name: 'Ada Lovelace' },
    { email: 'linus@dallio.local', name: 'Linus Torvalds' },
  ];
  const [ada] = await Promise.all(
    demoUsers.map((u) =>
      prisma.user.upsert({ where: { email: u.email }, update: { name: u.name }, create: u }),
    ),
  );

  // Idempotent demo tasks keyed by fixed ids.
  const demoTasks = [
    {
      id: '00000000-0000-4000-8000-000000000101',
      title: 'Set up local Postgres',
      description: 'Bring up the docker-compose db and run migrations.',
      status: 'DONE' as const,
      priority: 'HIGH' as const,
      ownerId: OWNER_ID,
      assigneeId: OWNER_ID,
    },
    {
      id: '00000000-0000-4000-8000-000000000102',
      title: 'Draft the REST API',
      description: 'Thin route handlers over core use-cases.',
      status: 'IN_PROGRESS' as const,
      priority: 'MEDIUM' as const,
      ownerId: OWNER_ID,
      assigneeId: ada.id,
    },
    {
      id: '00000000-0000-4000-8000-000000000103',
      title: 'Write the test matrix',
      description: null,
      status: 'TODO' as const,
      priority: 'LOW' as const,
      ownerId: OWNER_ID,
      assigneeId: null,
    },
  ];

  for (const task of demoTasks) {
    const { id, ...rest } = task;
    await prisma.task.upsert({ where: { id }, update: rest, create: task });
  }

  console.log(`Seeded owner ${owner.id} (${owner.email}). SEED_OWNER_ID=${owner.id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
