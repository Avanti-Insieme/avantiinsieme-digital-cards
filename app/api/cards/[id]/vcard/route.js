// Route entry for Save to Contacts. Implementation: features/cards/vcard.js
import { handleVCardGet } from '@/features/cards/vcard';

export const runtime = 'nodejs';

export async function GET(request, context) {
  return handleVCardGet(request, context);
}
