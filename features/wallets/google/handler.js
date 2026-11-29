// app/api/cards/[id]/google-wallet/route.js
// Generate Google Wallet save link

import { db } from '@/lib/db';
import { isFeatureEnabled } from '@/features/flags';
import { createGoogleWalletPass } from '@/features/wallets/google/pass';

export const runtime = 'nodejs';

export async function handleGoogleWalletGet(request, { params }) {
  if (!isFeatureEnabled('google-wallet')) {
    return new Response('Google Wallet is turned off', { status: 404 });
  }

  try {
    const { id } = await params;

    const card = await db.card.findUnique({
      where: { id },
    });

    if (!card) {
      return new Response('Card not found', { status: 404 });
    }

    const result = await createGoogleWalletPass({
      id: card.id,
      slug: card.slug,
      name: card.name,
      title: card.title,
      company: card.company,
      email: card.email,
      phone: card.phone,
      website: card.website,
      bgColor: card.bgColor,
      userId: card.userId,
    });

    if (!result.success) {
      return new Response(JSON.stringify({ error: result.error }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    await db.cardEvents.create({
      data: {
        cardId: card.id,
        eventType: 'google_wallet_save_requested',
      },
    });

    return new Response(JSON.stringify({ saveUrl: result.saveUrl }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Google Wallet API error:', error);
    return new Response('Internal server error', { status: 500 });
  }
}
