// Tests the real account actions, including Stripe cancellation.
jest.mock('@/auth', () => ({ auth: jest.fn() }));
jest.mock('@/lib/db', () => ({
  db: {
    subscription: { findUnique: jest.fn(), update: jest.fn() },
    user: { update: jest.fn() },
  },
}));
jest.mock('@/lib/stripe', () => ({
  stripe: { subscriptions: { cancel: jest.fn() } },
}));

const { auth } = require('@/auth');
const { db } = require('@/lib/db');
const { stripe } = require('@/lib/stripe');
const { disableAccount } = require('@/features/account/actions');

beforeEach(() => {
  jest.clearAllMocks();
  auth.mockResolvedValue({ user: { id: 'u1' } });
});

it('refuses when there is no session', async () => {
  auth.mockResolvedValue(null);
  expect(await disableAccount()).toEqual({ success: false, error: 'Unauthorized' });
  expect(db.user.update).not.toHaveBeenCalled();
});

it('cancels the Stripe subscription, then disables the user', async () => {
  db.subscription.findUnique.mockResolvedValue({ id: 's1', stripeSubscriptionId: 'sub_123', status: 'active' });
  stripe.subscriptions.cancel.mockResolvedValue({});
  db.subscription.update.mockResolvedValue({});
  db.user.update.mockResolvedValue({});

  expect(await disableAccount()).toEqual({ success: true });
  expect(stripe.subscriptions.cancel).toHaveBeenCalledWith('sub_123');
  expect(db.subscription.update).toHaveBeenCalledWith({
    where: { id: 's1' },
    data: { status: 'canceled', canceledAt: expect.any(Date) },
  });
  expect(db.user.update).toHaveBeenCalledWith({
    where: { id: 'u1' },
    data: { disabledAt: expect.any(Date) },
  });
});

it('leaves the account enabled if Stripe cancellation fails', async () => {
  db.subscription.findUnique.mockResolvedValue({ id: 's1', stripeSubscriptionId: 'sub_123', status: 'active' });
  stripe.subscriptions.cancel.mockRejectedValue(new Error('Stripe is down'));
  jest.spyOn(console, 'error').mockImplementation(() => {});

  const result = await disableAccount();
  expect(result.success).toBe(false);
  expect(db.user.update).not.toHaveBeenCalled();
});

it('disables a user who has no subscription without calling Stripe', async () => {
  db.subscription.findUnique.mockResolvedValue(null);
  db.user.update.mockResolvedValue({});

  expect(await disableAccount()).toEqual({ success: true });
  expect(stripe.subscriptions.cancel).not.toHaveBeenCalled();
});

it('does not cancel a subscription that is already canceled', async () => {
  db.subscription.findUnique.mockResolvedValue({ id: 's1', stripeSubscriptionId: 'sub_123', status: 'canceled' });
  db.user.update.mockResolvedValue({});

  expect(await disableAccount()).toEqual({ success: true });
  expect(stripe.subscriptions.cancel).not.toHaveBeenCalled();
});
