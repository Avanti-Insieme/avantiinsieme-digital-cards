// Stripe webhook handler: signature check, plan mapping, and subscription writes.
process.env.STRIPE_PRICE_SINGLE = 'price_single';
process.env.STRIPE_PRICE_UNLIMITED = 'price_unlimited';

jest.mock('@/lib/db', () => ({
  db: {
    subscription: { upsert: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
    user: { findUnique: jest.fn() },
  },
}));
jest.mock('@/lib/stripe', () => ({
  stripe: { webhooks: { constructEvent: jest.fn() } },
}));
jest.mock('@/lib/email', () => ({
  sendPaymentReceiptEmail: jest.fn(),
  sendPaymentFailedEmail: jest.fn(),
}));

const { db } = require('@/lib/db');
const { stripe } = require('@/lib/stripe');
const { sendPaymentReceiptEmail, sendPaymentFailedEmail } = require('@/lib/email');
const { handleStripeWebhook } = require('@/features/billing/webhook');

function request(body = '{}') {
  return { text: async () => body, headers: { get: () => 'sig_test' } };
}

function event(type, object) {
  return { type, data: { object } };
}

beforeEach(() => {
  jest.clearAllMocks();
  db.user.findUnique.mockResolvedValue({ id: 'u1', email: 'ada@example.com' });
});

it('rejects a request with an invalid signature', async () => {
  stripe.webhooks.constructEvent.mockImplementation(() => {
    throw new Error('bad signature');
  });
  const res = await handleStripeWebhook(request());
  expect(res.status).toBe(400);
  expect(db.subscription.upsert).not.toHaveBeenCalled();
});

it('checkout completed on the unlimited price saves an unlimited subscription and sends a receipt', async () => {
  stripe.webhooks.constructEvent.mockReturnValue(
    event('checkout.session.completed', {
      id: 'cs_1',
      subscription: 'sub_1',
      customer: 'cus_1',
      created: 1_800_000_000,
      metadata: { userId: 'u1', priceId: 'price_unlimited' },
    })
  );

  const res = await handleStripeWebhook(request());

  expect(res.status).toBe(200);
  expect(db.subscription.upsert).toHaveBeenCalledWith(
    expect.objectContaining({
      where: { userId: 'u1' },
      create: expect.objectContaining({ plan: 'unlimited', status: 'active', stripeSubscriptionId: 'sub_1' }),
    })
  );
  expect(sendPaymentReceiptEmail).toHaveBeenCalledWith({ email: 'ada@example.com', plan: 'unlimited' });
});

it('checkout completed with an unknown price fails without saving or emailing', async () => {
  stripe.webhooks.constructEvent.mockReturnValue(
    event('checkout.session.completed', {
      id: 'cs_2',
      subscription: 'sub_2',
      customer: 'cus_2',
      created: 1_800_000_000,
      metadata: { userId: 'u1', priceId: 'price_mystery' },
    })
  );

  const res = await handleStripeWebhook(request());

  expect(res.status).toBe(500);
  expect(db.subscription.upsert).not.toHaveBeenCalled();
  expect(sendPaymentReceiptEmail).not.toHaveBeenCalled();
});

it('subscription updated moves the plan to the price on the subscription', async () => {
  db.subscription.findUnique.mockResolvedValue({ id: 's1', plan: 'single', userId: 'u1' });
  stripe.webhooks.constructEvent.mockReturnValue(
    event('customer.subscription.updated', {
      id: 'sub_1',
      status: 'active',
      items: { data: [{ price: { id: 'price_unlimited' } }] },
      current_period_start: 1_800_000_000,
      current_period_end: 1_802_592_000,
      canceled_at: null,
    })
  );

  expect((await handleStripeWebhook(request())).status).toBe(200);
  expect(db.subscription.update).toHaveBeenCalledWith(
    expect.objectContaining({ where: { id: 's1' }, data: expect.objectContaining({ plan: 'unlimited', status: 'active' }) })
  );
});

it('subscription deleted marks the subscription canceled', async () => {
  db.subscription.findUnique.mockResolvedValue({ id: 's1', plan: 'single', userId: 'u1' });
  stripe.webhooks.constructEvent.mockReturnValue(event('customer.subscription.deleted', { id: 'sub_1' }));

  expect((await handleStripeWebhook(request())).status).toBe(200);
  expect(db.subscription.update).toHaveBeenCalledWith({
    where: { id: 's1' },
    data: { status: 'canceled', canceledAt: expect.any(Date) },
  });
});

it('payment failed sends the dunning email for the subscription owner', async () => {
  db.subscription.findUnique.mockResolvedValue({ id: 's1', plan: 'unlimited', userId: 'u1' });
  stripe.webhooks.constructEvent.mockReturnValue(event('invoice.payment_failed', { subscription: 'sub_1' }));

  expect((await handleStripeWebhook(request())).status).toBe(200);
  expect(sendPaymentFailedEmail).toHaveBeenCalledWith({ email: 'ada@example.com', plan: 'unlimited' });
});

it('ignores event types it does not handle', async () => {
  stripe.webhooks.constructEvent.mockReturnValue(event('charge.succeeded', {}));

  expect((await handleStripeWebhook(request())).status).toBe(200);
  expect(db.subscription.upsert).not.toHaveBeenCalled();
  expect(db.subscription.update).not.toHaveBeenCalled();
});
