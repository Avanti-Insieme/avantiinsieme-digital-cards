'use server';

import { db } from '@/lib/db';
import { auth } from '@/auth';
import { z } from 'zod';
import { getPlanInfo } from '@/lib/plans';
import { slugify } from '@/features/cards/slug';

// Optional URL fields: an empty string from the form means "not set"
const optionalUrl = z.preprocess(
  (v) => (v === '' ? null : v),
  z.string().url().nullable().optional()
);

const cardSchema = z.object({
  slug: z.string().min(3).max(50).regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, numbers, and hyphens'),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  jobTitle: z.string().min(1).max(100),
  company: z.string().min(1).max(100),
  bio: z.string().max(150).optional().nullable(),
  email: z.string().email(),
  phone: z.string().max(30).optional().nullable(),
  website: optionalUrl,
  location: z.string().max(100).optional().nullable(),
  linkedin: optionalUrl,
  twitter: optionalUrl,
  instagram: optionalUrl,
  themeIndex: z.number().min(0).max(4).default(0),
  fontIndex: z.number().min(0).max(1).default(0),
});

// Returns the first free address: john-doe, then john-doe-2, john-doe-3, ...
async function availableSlug(base) {
  for (let n = 1; n <= 500; n++) {
    const candidate = n === 1 ? base : `${base.slice(0, 50 - String(n).length - 1)}-${n}`;
    const taken = await db.card.findUnique({ where: { slug: candidate }, select: { id: true } });
    if (!taken) return candidate;
  }
  throw new Error('Could not find a free card address. Try a different name.');
}

export async function createCard(data) {
  try {
    const session = await auth();
    if (!session?.user?.id) throw new Error('Unauthorized');

    // The server builds the address from the name, so duplicate names are allowed.
    const requested = slugify(data?.slug || `${data?.firstName ?? ''} ${data?.lastName ?? ''}`);
    const validated = cardSchema.parse({ ...data, slug: requested });

    // Check plan limit (active subscription decides; otherwise free plan)
    const subscription = await db.subscription.findUnique({
      where: { userId: session.user.id },
    });
    const { plan, cardsLimit } = getPlanInfo(subscription);
    const cardCount = await db.card.count({ where: { userId: session.user.id } });

    if (cardCount >= cardsLimit) {
      throw new Error(
        plan === 'free'
          ? 'The free plan includes 1 card. Subscribe to create more.'
          : 'Single plan allows only 1 card. Upgrade to create more.'
      );
    }

    const slug = await availableSlug(validated.slug);

    const card = await db.card.create({
      data: {
        ...validated,
        slug,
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
        eventType: 'card_view',
        referrer: 'direct',
      },
    });

    return { success: true, card };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ---- Card photo (avatar). The image is stored in card_photos, not on the card row,
// so card lists never load image bytes.

const PHOTO_DATA_URL = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;
const MAX_PHOTO_BYTES = 1024 * 1024;

export async function uploadCardPhoto(cardId, dataUrl) {
  try {
    const session = await auth();
    if (!session?.user?.id) throw new Error('Unauthorized');

    const card = await db.card.findFirst({
      where: { id: cardId, userId: session.user.id },
      select: { id: true },
    });
    if (!card) throw new Error('Card not found');

    const match = PHOTO_DATA_URL.exec(typeof dataUrl === 'string' ? dataUrl : '');
    if (!match) throw new Error('Choose a JPEG, PNG or WebP image.');

    const contentType = match[1];
    const data = Buffer.from(match[2], 'base64');
    if (data.length === 0 || data.length > MAX_PHOTO_BYTES) {
      throw new Error('That photo is too large. Try a smaller image.');
    }

    const photoUrl = `/api/cards/${cardId}/photo?v=${Date.now()}`;
    await db.$transaction([
      db.cardPhoto.upsert({
        where: { cardId },
        create: { cardId, contentType, data },
        update: { contentType, data },
      }),
      db.card.update({ where: { id: cardId }, data: { photoUrl } }),
    ]);

    return { success: true, photoUrl };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function removeCardPhoto(cardId) {
  try {
    const session = await auth();
    if (!session?.user?.id) throw new Error('Unauthorized');

    const card = await db.card.findFirst({
      where: { id: cardId, userId: session.user.id },
      select: { id: true },
    });
    if (!card) throw new Error('Card not found');

    await db.$transaction([
      db.cardPhoto.deleteMany({ where: { cardId } }),
      db.card.update({ where: { id: cardId }, data: { photoUrl: null } }),
    ]);

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}
