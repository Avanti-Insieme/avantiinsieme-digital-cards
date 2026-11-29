// app/api/cards/[id]/google-wallet/route.js
// Generate Google Wallet save link

import { db } from '@/lib/db';
import { isFeatureEnabled } from '@/features/flags';
import { createGoogleWalletPass } from '@/features/wallets/google/pass';
import { cardForPass } from '@/features/wallets/cardForPass';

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

    // Only published cards can be saved, matching what the public page shows.
    if (!card || !card.isPublished) {
      return new Response('Card not found', { status: 404 });
    }

    const result = await createGoogleWalletPass(cardForPass(card));

    if (!result.success) {
      return new Response(JSON.stringify({ error: result.error }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    await db.cardEvent.create({
      data: {
        cardId: card.id,
        eventType: 'google_wallet_save_requested',
      },
    });

    // Send the visitor straight to Google's save page.
    return new Response(null, {
      status: 302,
      headers: { Location: result.saveUrl },
    });
  } catch (error) {
    console.error('Google Wallet API error:', error);
    return new Response('Internal server error', { status: 500 });
  }
}
