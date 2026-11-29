// prisma/seed.js
// Development seed data. Refuses to run in production.

import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';

const db = new PrismaClient();

// Test admin account for local development only.
const TEST_ADMIN = {
  email: 'admin@test.com',
  password: 'password',
  name: 'Admin Test',
};

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to seed test data in production');
  }

  // Remove previous seed users (subscriptions cascade)
  await db.user.deleteMany({
    where: {
      email: { in: ['test@avanti.cards', 'demo@avanti.cards', TEST_ADMIN.email] },
    },
  });

  // Test user (no subscription)
  await db.user.create({
    data: {
      email: 'test@avanti.cards',
      name: 'Test User',
    },
  });

  // Demo user with an active unlimited subscription
  const demoUser = await db.user.create({
    data: {
      email: 'demo@avanti.cards',
      name: 'Demo User',
    },
  });

  // Test admin: password login, verified email, unlimited plan
  const passwordHash = await hash(TEST_ADMIN.password, 10);
  const adminUser = await db.user.create({
    data: {
      email: TEST_ADMIN.email,
      name: TEST_ADMIN.name,
      passwordHash,
      emailVerified: new Date(),
    },
  });

  const start = new Date();
  const end = new Date();
  end.setDate(end.getDate() + 30);

  await db.subscription.create({
    data: {
      userId: demoUser.id,
      plan: 'unlimited',
      status: 'active',
      stripeCustomerId: 'cus_demo123',
      stripeSubscriptionId: 'sub_demo123',
      currentPeriodStart: start,
      currentPeriodEnd: end,
    },
  });

  await db.subscription.create({
    data: {
      userId: adminUser.id,
      plan: 'unlimited',
      status: 'active',
      stripeCustomerId: 'cus_admin_test',
      stripeSubscriptionId: 'sub_admin_test',
      currentPeriodStart: start,
      currentPeriodEnd: end,
    },
  });

  console.log('✅ Seed data created:');
  console.log('  - test@avanti.cards (no subscription)');
  console.log('  - demo@avanti.cards (unlimited plan active)');
  console.log('  - admin@test.com (unlimited plan active, password login)');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
