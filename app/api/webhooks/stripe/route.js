// Route entry for Stripe webhooks. Implementation: features/billing/webhook.js
import { handleStripeWebhook } from '@/features/billing/webhook';

export const runtime = 'nodejs';

export async function POST(request) {
  return handleStripeWebhook(request);
}
