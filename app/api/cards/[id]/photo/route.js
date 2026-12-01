// Route entry for card photos. Implementation: features/cards/photo/handler.js
import { handleCardPhotoGet } from '@/features/cards/photo/handler';

export const runtime = 'nodejs';

export async function GET(request, context) {
  return handleCardPhotoGet(request, context);
}
