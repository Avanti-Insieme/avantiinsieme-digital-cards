// app/api/cards/[id]/apple-wallet/route.js
// Generate and download Apple Wallet (.pkpass) pass

import { auth } from '@/auth';
import { db } from '@/lib/db';
import { isFeatureEnabled } from '@/features/flags';
import { generateAppleWalletPass } from '@/features/wallets/apple/pass';
import JSZip from 'jszip';

export const runtime = 'nodejs';

export async function handleAppleWalletGet(request, { params }) {
  if (!isFeatureEnabled('apple-wallet')) {
    return new Response('Apple Wallet is turned off', { status: 404 });
  }

  try {
    const session = await auth();
    if (!session?.user?.id) {
      return new Response('Unauthorized', { status: 401 });
    }

    const { id } = await params;

    // Get card
    const card = await db.card.findUnique({
      where: { id },
      include: { user: true },
    });

    if (!card || card.userId !== session.user.id) {
      return new Response('Not found', { status: 404 });
    }

    // Check subscription
    const subscription = await db.subscription.findUnique({
      where: { userId: session.user.id },
    });

    if (!subscription || subscription.status !== 'active') {
      return new Response('Active subscription required', { status: 403 });
    }

    // Generate Apple Wallet pass
    const passResult = await generateAppleWalletPass({
      id: card.id,
      slug: card.slug,
      name: card.name,
      title: card.title,
      company: card.company,
      email: card.email,
      phone: card.phone,
      website: card.website,
      address: card.address,
      bgColor: card.bgColor,
      fgColor: card.fgColor,
      labelColor: card.labelColor,
    });

    if (!passResult.success) {
      return new Response('Failed to generate pass', { status: 500 });
    }

    // Create zip file (.pkpass is a zip archive)
    const zip = new JSZip();

    for (const [filename, content] of Object.entries(passResult.files)) {
      zip.file(filename, content);
    }

    const zipBuffer = await zip.generateAsync({ type: 'arraybuffer' });

    // Log event
    await db.cardEvents.create({
      data: {
        cardId: card.id,
        eventType: 'apple_wallet_download',
        userAgent: request.headers.get('user-agent') || 'unknown',
      },
    });

    return new Response(zipBuffer, {
      headers: {
        'Content-Type': 'application/vnd.apple.pkpass',
        'Content-Disposition': `attachment; filename="${passResult.filename}"`,
      },
    });
  } catch (error) {
    console.error('Apple Wallet generation error:', error);
    return new Response('Internal server error', { status: 500 });
  }
}
