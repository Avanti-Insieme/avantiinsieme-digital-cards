'use server';

// features/billing/actions.js
// Billing and subscription management server actions

import { auth } from '@/auth';
import { db } from '@/lib/db';
import { stripe } from '@/lib/stripe';
import { getPlanInfo } from '@/lib/plans';
import { z } from 'zod';
import { isFeatureEnabled } from '@/features/flags';

const ACTIVE_STATUSES = ['active', 'trialing'];

const createCheckoutSchema = z.object({
  planType: z.enum(['single', 'unlimited']),
  successUrl: z.string().url(),
  cancelUrl: z.string().url(),
});

// The server picks the Stripe price, so the client never sends a price ID.
function priceIdFor(planType) {
  return planType === 'unlimited'
    ? process.env.STRIPE_PRICE_UNLIMITED
    : process.env.STRIPE_PRICE_SINGLE;
}

export async function createCheckoutSession(data) {
  if (!isFeatureEnabled('billing')) {
    return { success: false, error: 'Billing is turned off.' };
  }
  try {
    const validated = createCheckoutSchema.parse(data);

    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: 'Unauthorized' };
    }

    const subscription = await db.subscription.findUnique({
      where: { userId: session.user.id },
    });

    // Plan changes for existing subscribers go through the billing portal
    if (subscription && ACTIVE_STATUSES.includes(subscription.status)) {
      return {
        success: false,
        error: 'You already have an active subscription. Use "Manage billing" to change plans.',
      };
    }

    const priceId = priceIdFor(validated.planType);
    if (!priceId) {
      return { success: false, error: 'This plan is not available yet.' };
    }

    let stripeCustomerId = subscription?.stripeCustomerId;
    if (!stripeCustomerId) {
      const customer = await stripe.customers.create({
        email: session.user.email,
        name: session.user.name || session.user.email,
        metadata: { userId: session.user.id },
      });
      stripeCustomerId = customer.id;
    }

    const checkoutSession = await stripe.checkout.sessions.create({
      customer: stripeCustomerId,
      payment_method_types: ['card'],
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: validated.successUrl,
      cancel_url: validated.cancelUrl,
      metadata: {
        userId: session.user.id,
        priceId,
      },
    });

    return {
      success: true,
      sessionId: checkoutSession.id,
      url: checkoutSession.url,
    };
  } catch (error) {
    console.error('Checkout session creation error:', error);
    return {
      success: false,
      error: error.message || 'Failed to create checkout session',
    };
  }
}

// Opens the Stripe billing portal (change plan, update card, invoices, cancel)
export async function createPortalSession(returnUrl) {
  if (!isFeatureEnabled('billing')) {
    return { success: false, error: 'Billing is turned off.' };
  }
  try {
    const validatedReturnUrl = z.string().url().parse(returnUrl);

    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: 'Unauthorized' };
    }

    const subscription = await db.subscription.findUnique({
      where: { userId: session.user.id },
    });

    if (!subscription?.stripeCustomerId) {
      return { success: false, error: 'No billing account yet. Subscribe to a plan first.' };
    }

    const portal = await stripe.billingPortal.sessions.create({
      customer: subscription.stripeCustomerId,
      return_url: validatedReturnUrl,
    });

    return { success: true, url: portal.url };
  } catch (error) {
    console.error('Billing portal error:', error);
    return { success: false, error: error.message || 'Could not open billing portal' };
  }
}

export async function getSubscription() {
  if (!isFeatureEnabled('billing')) {
    return { success: false, error: 'Billing is turned off.' };
  }
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: 'Unauthorized' };
    }

    const subscription = await db.subscription.findUnique({
      where: { userId: session.user.id },
    });

    if (!subscription) {
      return {
        success: true,
        subscription: {
          plan: 'free',
          status: 'inactive',
        },
      };
    }

    return {
      success: true,
      subscription: {
        id: subscription.id,
        plan: subscription.plan,
        status: subscription.status,
        currentPeriodStart: subscription.currentPeriodStart,
        currentPeriodEnd: subscription.currentPeriodEnd,
        canceledAt: subscription.canceledAt,
        stripeCustomerId: subscription.stripeCustomerId,
        stripeSubscriptionId: subscription.stripeSubscriptionId,
      },
    };
  } catch (error) {
    console.error('Get subscription error:', error);
    return { success: false, error: error.message };
  }
}

export async function cancelSubscription() {
  if (!isFeatureEnabled('billing')) {
    return { success: false, error: 'Billing is turned off.' };
  }
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: 'Unauthorized' };
    }

    const subscription = await db.subscription.findUnique({
      where: { userId: session.user.id },
    });

    if (!subscription || !subscription.stripeSubscriptionId) {
      return { success: false, error: 'No active subscription' };
    }

    await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
      cancel_at_period_end: true,
    });

    await db.subscription.update({
      where: { id: subscription.id },
      data: { canceledAt: new Date() },
    });

    return { success: true };
  } catch (error) {
    console.error('Cancel subscription error:', error);
    return { success: false, error: error.message };
  }
}

export async function getUsage() {
  if (!isFeatureEnabled('billing')) {
    return { success: false, error: 'Billing is turned off.' };
  }
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: 'Unauthorized' };
    }

    const subscription = await db.subscription.findUnique({
      where: { userId: session.user.id },
    });

    const cardCount = await db.card.count({
      where: { userId: session.user.id },
    });

    const { plan, cardsLimit } = getPlanInfo(subscription);

    return {
      success: true,
      usage: {
        plan,
        cardsUsed: cardCount,
        cardsLimit,
      },
    };
  } catch (error) {
    console.error('Get usage error:', error);
    return { success: false, error: error.message };
  }
}
