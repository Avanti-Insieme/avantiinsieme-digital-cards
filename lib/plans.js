// lib/plans.js
// Plan limits in one place. Server-side only.

export const UNLIMITED_CARDS = 99999;

const ACTIVE_STATUSES = ['active', 'trialing'];

// Only an active subscription counts. Anything else is the free plan.
// Free and Single both allow 1 card; Unlimited allows many.
export function getPlanInfo(subscription) {
  const isActive = Boolean(subscription && ACTIVE_STATUSES.includes(subscription.status));
  const plan =
    isActive && (subscription.plan === 'single' || subscription.plan === 'unlimited')
      ? subscription.plan
      : 'free';
  const cardsLimit = plan === 'unlimited' ? UNLIMITED_CARDS : 1;
  return { plan, cardsLimit };
}
