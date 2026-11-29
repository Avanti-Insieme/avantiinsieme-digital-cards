// Route entry for share events. Implementation: features/sharing/share.js
import { handleShareEvent } from '@/features/sharing/share';

export const runtime = 'nodejs';

export async function POST(request, context) {
  return handleShareEvent(request, context);
}
