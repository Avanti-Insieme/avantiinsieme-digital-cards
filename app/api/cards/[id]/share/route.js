// app/api/cards/[id]/share/route.js
// Log social sharing events

import { db } from '@/lib/db';

export const runtime = 'nodejs';

export async function POST(request, { params }) {
  try {
    const { id } = params;
    const { platform } = await request.json();

    if (!id || !platform) {
      return new Response('Missing parameters', { status: 400 });
    }

    // Log event
    await db.cardEvents.create({
      data: {
        cardId: id,
        eventType: `social_share_${platform}`,
      },
    });

    return new Response(JSON.stringify({ success: true }), {
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Share event error:', error);
    return new Response('Internal server error', { status: 500 });
  }
}
