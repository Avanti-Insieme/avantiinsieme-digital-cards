import { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';

const db = new PrismaClient();

async function main() {
  // Delete existing test users
  await db.user.deleteMany({
    where: {
      email: {
        in: ['test@avanti.cards', 'demo@avanti.cards'],
      },
    },
  });

  // Create test user with verified email
  const testUser = await db.user.create({
    data: {
      email: 'test@avanti.cards',
      // emailVerified: new Date(), // Auto-verified in dev
      name: 'Test User',
    },
  });

  // Create demo user with subscription
  const demoUser = await db.user.create({
    data: {
      email: 'demo@avanti.cards',
      // emailVerified: new Date(),
      name: 'Demo User',
    },
  });

  // Add subscription to demo user
  let cur = new Date();
  await db.subscription.create({
    data: {
      userId: demoUser.id,
      plan: 'unlimited',
      status: 'active',
      stripeCustomerId: 'cus_demo123',
      stripeSubscriptionId: 'sub_demo123',
      currentPeriodStart: cur,
      currentPeriodEnd: new Date(cur.setDate(cur.getDate() + 30))
    },
  });

  console.log('✅ Seed data created:');
  console.log(`  - test@avanti.cards (no subscription)`);
  console.log(`  - demo@avanti.cards (unlimited plan active)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
