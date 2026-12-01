// Serves a card's photo. Published cards are public; unpublished cards only to their owner.
import { db } from '@/lib/db';
import { auth } from '@/auth';

export async function handleCardPhotoGet(request, { params }) {
  const { id } = await params;

  const photo = await db.cardPhoto.findUnique({
    where: { cardId: id },
    include: { card: { select: { isPublished: true, userId: true } } },
  });
  if (!photo) return new Response('Not found', { status: 404 });

  const { isPublished, userId } = photo.card;
  if (!isPublished) {
    const session = await auth();
    if (session?.user?.id !== userId) return new Response('Not found', { status: 404 });
  }

  return new Response(new Uint8Array(photo.data), {
    headers: {
      'Content-Type': photo.contentType,
      'Cache-Control': isPublished ? 'public, max-age=86400' : 'private, no-store',
    },
  });
}
