// app/api/webhooks/stripe/route.js
// Stripe webhook handler for subscription events

import { stripe } from '@/lib/stripe';
import { db } from '@/lib/db';
import { sendPaymentReceiptEmail } from '@/lib/email';

export const runtime = 'nodejs';
const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

async function handleCheckoutSessionCompleted(event) {
  const session = event.data.object;
  
  // Get metadata
  const { userId, priceId } = session.metadata;
  
  // Find price to determine plan
  let planType = 'single';
  if (priceId === process.env.STRIPE_PRICE_UNLIMITED) {
    planType = 'unlimited';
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
    const amount = session.amount_total;
    const planName = planType === 'unlimited' ? 'Unlimited Cards' : 'Single Card';
    await sendPaymentReceiptEmail(user.email, planName, amount, new Date());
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
    // TODO: Send dunning email via Resend
    console.log(`Payment failed for ${user.email}`);
  }
}

export async function POST(request) {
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
