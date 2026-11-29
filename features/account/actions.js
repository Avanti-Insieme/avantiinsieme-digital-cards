// features/account/actions.js
// Account actions. Disabling keeps the data; it blocks sign-in and cancels billing.

'use server';

import { auth } from '@/auth';
import { db } from '@/lib/db';
import { stripe } from '@/lib/stripe';

export async function disableAccount() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: 'Unauthorized' };
    }
    const userId = session.user.id;

    // Cancel billing first. If Stripe fails, the account stays enabled
    // so the user is never disabled while still being charged.
    const subscription = await db.subscription.findUnique({ where: { userId } });
    if (subscription?.stripeSubscriptionId && subscription.status !== 'canceled') {
      await stripe.subscriptions.cancel(subscription.stripeSubscriptionId);
      await db.subscription.update({
        where: { id: subscription.id },
        data: { status: 'canceled', canceledAt: new Date() },
      });
    }

    await db.user.update({
      where: { id: userId },
      data: { disabledAt: new Date() },
    });

    return { success: true };
  } catch (error) {
    console.error('Disable account error:', error);
    return { success: false, error: 'Could not disable your account. Your subscription may still be active; please try again.' };
  }
}
