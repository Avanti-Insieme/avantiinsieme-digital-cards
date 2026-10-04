'use server';

import { db } from '@/lib/db';
import { auth } from '@/app/api/auth/[...nextauth]/route';
import { z } from 'zod';

const cardSchema = z.object({
  slug: z.string().min(3).max(50).regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, numbers, and hyphens'),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  jobTitle: z.string().min(1).max(100),
  company: z.string().min(1).max(100),
  bio: z.string().max(150).optional().nullable(),
  email: z.string().email(),
  phone: z.string().max(30).optional().nullable(),
  website: z.string().url().optional().nullable(),
  location: z.string().max(100).optional().nullable(),
  linkedin: z.string().url().optional().nullable(),
  twitter: z.string().url().optional().nullable(),
  instagram: z.string().url().optional().nullable(),
  themeIndex: z.number().min(0).max(4).default(0),
  fontIndex: z.number().min(0).max(1).default(0),
});

export async function createCard(data) {
  try {
    const session = await auth();
    if (!session?.user?.id) throw new Error('Unauthorized');

    const validated = cardSchema.parse(data);

    // Check plan limit
    const cardCount = await db.card.count({ where: { userId: session.user.id } });
    const subscription = await db.subscription.findUnique({
      where: { userId: session.user.id },
    });

    if (subscription?.plan === 'single' && cardCount >= 1) {
      throw new Error('Single plan allows only 1 card. Upgrade to create more.');
    }

    // Check slug uniqueness
    const existing = await db.card.findUnique({ where: { slug: validated.slug } });
    if (existing) {
      throw new Error('This card name is already taken. Try another.');
    }

    const card = await db.card.create({
      data: {
        ...validated,
        userId: session.user.id,
        isPublished: true,
      },
    });

    return { success: true, card };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function updateCard(cardId, data) {
  try {
    const session = await auth();
    if (!session?.user?.id) throw new Error('Unauthorized');

    const card = await db.card.findFirst({
      where: { id: cardId, userId: session.user.id },
    });
    if (!card) throw new Error('Card not found');

    const validated = cardSchema.parse(data);

    // Check slug uniqueness (excluding current card)
    if (validated.slug !== card.slug) {
      const existing = await db.card.findUnique({ where: { slug: validated.slug } });
      if (existing) {
        throw new Error('This card name is already taken. Try another.');
      }
    }

    const updated = await db.card.update({
      where: { id: cardId },
      data: validated,
    });

    return { success: true, card: updated };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function getCard(cardId) {
  try {
    const session = await auth();
    if (!session?.user?.id) throw new Error('Unauthorized');

    const card = await db.card.findFirst({
      where: { id: cardId, userId: session.user.id },
    });
    if (!card) throw new Error('Card not found');

    return { success: true, card };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function listCards() {
  try {
    const session = await auth();
    if (!session?.user?.id) throw new Error('Unauthorized');

    const cards = await db.card.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
    });

    return { success: true, cards };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function deleteCard(cardId) {
  try {
    const session = await auth();
    if (!session?.user?.id) throw new Error('Unauthorized');

    const card = await db.card.findFirst({
      where: { id: cardId, userId: session.user.id },
    });
    if (!card) throw new Error('Card not found');

    await db.card.delete({ where: { id: cardId } });

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function getPublicCard(slug) {
  try {
    const card = await db.card.findUnique({ where: { slug } });
    if (!card || !card.isPublished) throw new Error('Card not found');

    // Log view event
    await db.cardEvent.create({
      data: {
        cardId: card.id,
        userId: card.userId,
        type: 'web_view',
      },
    });

    return { success: true, card };
  } catch (error) {
    return { success: false, error: error.message };
  }
}
