// app/dashboard/billing/page.jsx
// Billing and subscription management page

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { 
  getSubscription, 
  getUsage, 
  createCheckoutSession,
  cancelSubscription,
  createPortalSession,
} from '@/features/billing/actions';
import styles from '@/styles/billing.module.css';

export default function BillingPage() {
  const router = useRouter();
  const [subscription, setSubscription] = useState(null);
  const [usage, setUsage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function loadData() {
      try {
        const [subRes, usageRes] = await Promise.all([
          getSubscription(),
          getUsage(),
        ]);

        if (subRes.success) {
          setSubscription(subRes.subscription);
        } else {
          setError(subRes.error);
        }

        if (usageRes.success) {
          setUsage(usageRes.usage);
        }
      } catch (err) {
        setError('Failed to load billing data');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  const handleUpgrade = async (planType) => {
    try {
      setCheckoutLoading(true);
      setError(null);

      const result = await createCheckoutSession({
        planType,
        successUrl: `${window.location.origin}/dashboard/billing?success=true`,
        cancelUrl: `${window.location.origin}/dashboard/billing?canceled=true`,
      });

      if (result.success && result.url) {
        window.location.href = result.url;
      } else {
        setError(result.error || 'Failed to create checkout session');
      }
    } catch (err) {
      setError('An error occurred');
      console.error(err);
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handlePortal = async () => {
    setError(null);
    const result = await createPortalSession(window.location.href);
    if (result.success && result.url) {
      window.location.href = result.url;
    } else {
      setError(result.error || 'Could not open billing portal');
    }
  };

  const handleCancel = async () => {
    if (!confirm('Are you sure you want to cancel your subscription? You will lose access after your billing period ends.')) {
      return;
    }

    try {
      const result = await cancelSubscription();
      if (result.success) {
        // Reload subscription data
        const subRes = await getSubscription();
        if (subRes.success) {
          setSubscription(subRes.subscription);
        }
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Failed to cancel subscription');
      console.error(err);
    }
  };

  if (loading) {
    return <div className={styles.container}><p>Loading billing information...</p></div>;
  }

  const isPremium = subscription?.plan && subscription.plan !== 'free';
  const canUpgrade = !isPremium || subscription.plan === 'single';
  const hasActiveSub =
    subscription?.status === 'active' &&
    (subscription.plan === 'single' || subscription.plan === 'unlimited');

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>Billing & Subscription</h1>
        <p>Manage your Avanti Cards subscription</p>
      </div>

      {error && <div className={styles.error}>{error}</div>}

      {/* Current Plan */}
      <section className={styles.section}>
        <h2>Current Plan</h2>
        <div className={styles.planCard}>
          <div className={styles.planInfo}>
            <h3>
              {subscription?.plan === 'single' && 'Single Card'}
              {subscription?.plan === 'unlimited' && 'Unlimited Cards'}
              {subscription?.plan === 'free' && 'Free'}
            </h3>
            <p className={styles.price}>
              {subscription?.plan === 'single' && '$5.99/month'}
              {subscription?.plan === 'unlimited' && '$9.99/month'}
              {subscription?.plan === 'free' && 'Free'}
            </p>
            {subscription?.status && (
              <p className={styles.status}>
                Status: <span>{subscription.status}</span>
              </p>
            )}
            {subscription?.currentPeriodEnd && (
              <p className={styles.periodEnd}>
                Renews: {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
              </p>
            )}
            {subscription?.canceledAt && (
              <p className={styles.canceledAt}>
                Cancels: {new Date(subscription.canceledAt).toLocaleDateString()}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Usage */}
      {usage && (
        <section className={styles.section}>
          <h2>Usage</h2>
          <div className={styles.usageCard}>
            <div className={styles.usageItem}>
              <span>Digital Cards Created</span>
              <span className={styles.usageValue}>
                {usage.cardsUsed} / {usage.cardsLimit === 99999 ? '∞' : usage.cardsLimit}
              </span>
            </div>
            {usage.cardsUsed >= usage.cardsLimit && usage.cardsLimit < 99999 && (
              <p className={styles.warning}>
                You've reached your card limit. Upgrade to create more cards.
              </p>
            )}
          </div>
        </section>
      )}

      {/* Pricing Plans */}
      <section className={styles.section}>
        <h2>Available Plans</h2>
        <div className={styles.pricingGrid}>
          {/* Single Card Plan */}
          <div className={`${styles.pricingCard} ${subscription?.plan === 'single' ? styles.active : ''}`}>
            <h3>Single Card</h3>
            <p className={styles.price}>$5.99<span>/month</span></p>
            <ul className={styles.features}>
              <li>✓ 1 Digital Card</li>
              <li>✓ Apple Wallet & Google Wallet</li>
              <li>✓ Custom Branding</li>
              <li>✓ Analytics</li>
            </ul>
            {subscription?.plan === 'single' ? (
              <button className={styles.btnCurrent} disabled>
                Current Plan
              </button>
            ) : (
              <button
                className={styles.btnPrimary}
                onClick={() => (hasActiveSub ? handlePortal() : handleUpgrade('single'))}
                disabled={checkoutLoading}
              >
                {checkoutLoading ? 'Processing...' : 'Upgrade Now'}
              </button>
            )}
          </div>

          {/* Unlimited Cards Plan */}
          <div className={`${styles.pricingCard} ${subscription?.plan === 'unlimited' ? styles.active : ''}`}>
            <h3>Unlimited Cards</h3>
            <p className={styles.price}>$9.99<span>/month</span></p>
            <ul className={styles.features}>
              <li>✓ Unlimited Digital Cards</li>
              <li>✓ Apple Wallet & Google Wallet</li>
              <li>✓ Custom Branding</li>
              <li>✓ Advanced Analytics</li>
              <li>✓ Priority Support</li>
            </ul>
            {subscription?.plan === 'unlimited' ? (
              <button className={styles.btnCurrent} disabled>
                Current Plan
              </button>
            ) : (
              <button
                className={styles.btnPrimary}
                onClick={() => (hasActiveSub ? handlePortal() : handleUpgrade('unlimited'))}
                disabled={checkoutLoading}
              >
                {checkoutLoading ? 'Processing...' : 'Upgrade Now'}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Cancel Subscription */}
      {isPremium && subscription?.status === 'active' && !subscription?.canceledAt && (
        <section className={styles.section}>
          <h2>Manage Subscription</h2>
          <button 
            className={styles.btnDanger}
            onClick={handleCancel}
          >
            Cancel Subscription
          </button>
          <p className={styles.cancelInfo}>
            You can cancel at any time. Your subscription will remain active until the end of the current billing period.
          </p>
        </section>
      )}

      {/* Invoice History */}
      <section className={styles.section}>
        <h2>Invoices</h2>
        <p>Manage your invoices and billing history in the Stripe customer portal.</p>
        <button
          className={styles.btnSecondary}
          onClick={handlePortal}
        >
          View Invoice History
        </button>
      </section>
    </div>
  );
}
