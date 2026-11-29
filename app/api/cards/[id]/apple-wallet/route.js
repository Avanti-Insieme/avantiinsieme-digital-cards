// Route entry for Apple Wallet. Implementation: features/wallets/apple/handler.js
import { handleAppleWalletGet } from '@/features/wallets/apple/handler';

export const runtime = 'nodejs';

export async function GET(request, context) {
  return handleAppleWalletGet(request, context);
}
