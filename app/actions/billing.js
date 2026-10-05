// app/actions/billing.js
// Billing and subscription management server actions

'use server';

import { auth } from '@/auth';
import { db } from '@/lib/db';
import { stripe } from '@/lib/stripe';
import { z } from 'zod';

const createCheckoutSchema = z.object({
  priceId: z.string().min(1),
  planType: z.enum(['single', 'unlimited']),
  successUrl: z.string().url(),
  cancelUrl: z.string().url(),
});

export async function createCheckoutSession(data) {
  try {
    // Validate input
    const validated = createCheckoutSchema.parse(data);

    // Get authenticated user
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: 'Unauthorized' };
    }

    // Get or create Stripe customer
    let subscription = await db.subscription.findUnique({
      where: { userId: session.user.id },
    });

    let stripeCustomerId = subscription?.stripeCustomerId;

    if (!stripeCustomerId) {
      // Create new customer
      const customer = await stripe.customers.create({
        email: session.user.email,
        name: session.user.name || session.user.email,
        metadata: {
          userId: session.user.id,
        },
      });
      stripeCustomerId = customer.id;
    }

    // Create checkout session
    const checkoutSession = await stripe.checkout.sessions.create({
      customer: stripeCustomerId,
      payment_method_types: ['card'],
      mode: 'subscription',
      line_items: [
        {
          price: validated.priceId,
          quantity: 1,
        },
      ],
      success_url: validated.successUrl,
      cancel_url: validated.cancelUrl,
      metadata: {
        userId: session.user.id,
        priceId: validated.priceId,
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

export async function getSubscription() {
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

    // Cancel at Stripe
    await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
      cancel_at_period_end: true,
    });

    // Update local record
    await db.subscription.update({
      where: { id: subscription.id },
      data: {
        canceledAt: new Date(),
      },
    });

    return { success: true };
  } catch (error) {
    console.error('Cancel subscription error:', error);
    return { success: false, error: error.message };
  }
}

export async function getUsage() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: 'Unauthorized' };
    }

    // Get user's plan
    const subscription = await db.subscription.findUnique({
      where: { userId: session.user.id },
    });

    // Count user's cards
    const cardCount = await db.card.count({
      where: { userId: session.user.id },
    });

    const plan = subscription?.plan || 'free';

    return {
      success: true,
      usage: {
        plan,
        cardsUsed: cardCount,
        cardsLimit: plan === 'single' ? 1 : plan === 'unlimited' ? 99999 : 0,
      },
    };
  } catch (error) {
    console.error('Get usage error:', error);
    return { success: false, error: error.message };
  }
}
