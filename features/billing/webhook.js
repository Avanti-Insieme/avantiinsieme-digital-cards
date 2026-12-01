// app/api/webhooks/stripe/route.js
// Stripe webhook handler for subscription events

import { stripe } from '@/lib/stripe';
import { db } from '@/lib/db';
import { sendPaymentReceiptEmail, sendPaymentFailedEmail } from '@/lib/email';
import { isFeatureEnabled } from '@/features/flags';

export const runtime = 'nodejs';
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

// Map a Stripe price ID back to our plan name
function planFromPrice(priceId) {
  if (priceId && priceId === process.env.STRIPE_PRICE_UNLIMITED) return 'unlimited';
  if (priceId && priceId === process.env.STRIPE_PRICE_SINGLE) return 'single';
  return null;
}

async function handleCheckoutSessionCompleted(event) {
  const session = event.data.object;
  
  // Get metadata
  const { userId, priceId } = session.metadata;
  
  // Map the price we sent at checkout to a plan. An unknown price means the
  // environment is misconfigured, so fail loudly: the webhook returns 500 and
  // Stripe retries, instead of saving the subscription on the wrong plan.
  const planType = planFromPrice(priceId);
  if (!planType) {
    throw new Error(`Unknown price ID ${priceId} on checkout session ${session.id}`);
  }

  // Create or update subscription record
  await db.subscription.upsert({
    where: { userId },
    update: {
      stripeSubscriptionId: session.subscription,
      stripeCustomerId: session.customer,
      plan: planType,
      status: 'active',
      currentPeriodStart: new Date(session.created * 1000),
      currentPeriodEnd: new Date((session.created + 30 * 24 * 60 * 60) * 1000),
    },
    create: {
      userId,
      stripeSubscriptionId: session.subscription,
      stripeCustomerId: session.customer,
      plan: planType,
      status: 'active',
      currentPeriodStart: new Date(session.created * 1000),
      currentPeriodEnd: new Date((session.created + 30 * 24 * 60 * 60) * 1000),
    },
  });

  // Send receipt email
  const user = await db.user.findUnique({ where: { id: userId } });
  if (user) {
    await sendPaymentReceiptEmail({ email: user.email, plan: planType });
  }
}

async function handleCustomerSubscriptionUpdated(event) {
  const subscription = event.data.object;
  
  // Find user by subscription
  const sub = await db.subscription.findUnique({
    where: { stripeSubscriptionId: subscription.id },
  });

  if (!sub) return;

  // Update subscription status
  await db.subscription.update({
    where: { id: sub.id },
    data: {
      status: subscription.status,
      plan: planFromPrice(subscription.items?.data?.[0]?.price?.id) ?? sub.plan,
      currentPeriodStart: new Date(subscription.current_period_start * 1000),
      currentPeriodEnd: new Date(subscription.current_period_end * 1000),
      canceledAt: subscription.canceled_at ? new Date(subscription.canceled_at * 1000) : null,
    },
  });
}

async function handleCustomerSubscriptionDeleted(event) {
  const subscription = event.data.object;
  
  const sub = await db.subscription.findUnique({
    where: { stripeSubscriptionId: subscription.id },
  });

  if (!sub) return;

  // Mark as canceled
  await db.subscription.update({
    where: { id: sub.id },
    data: {
      status: 'canceled',
      canceledAt: new Date(),
    },
  });
}

async function handleInvoicePaymentFailed(event) {
  const invoice = event.data.object;
  
  // Find user by subscription
  const sub = await db.subscription.findUnique({
    where: { stripeSubscriptionId: invoice.subscription },
  });

  if (!sub) return;

  // Send dunning email
  const user = await db.user.findUnique({ where: { id: sub.userId } });
  if (user) {
    await sendPaymentFailedEmail({ email: user.email, plan: sub.plan });
  }
}

export async function handleStripeWebhook(request) {
  if (!isFeatureEnabled('billing')) {
    return new Response('Billing is turned off', { status: 404 });
  }

  try {
    const body = await request.text();
    const signature = request.headers.get('stripe-signature');

    // Verify webhook signature
    let event;
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (err) {
      console.error('Webhook signature verification failed:', err.message);
      return new Response('Webhook Error', { status: 400 });
    }

    // Handle different event types
    switch (event.type) {
      case 'checkout.session.completed':
        await handleCheckoutSessionCompleted(event);
        break;
      case 'customer.subscription.updated':
        await handleCustomerSubscriptionUpdated(event);
        break;
      case 'customer.subscription.deleted':
        await handleCustomerSubscriptionDeleted(event);
        break;
      case 'invoice.payment_failed':
        await handleInvoicePaymentFailed(event);
        break;
    }

    return new Response(JSON.stringify({ received: true }), { status: 200 });
  } catch (error) {
    console.error('Webhook handler error:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}
