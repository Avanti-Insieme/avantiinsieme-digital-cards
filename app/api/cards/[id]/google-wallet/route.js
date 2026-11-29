// Route entry for Google Wallet. Implementation: features/wallets/google/handler.js
import { handleGoogleWalletGet } from '@/features/wallets/google/handler';

export const runtime = 'nodejs';

export async function GET(request, context) {
  return handleGoogleWalletGet(request, context);
}
