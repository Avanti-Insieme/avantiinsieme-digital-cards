'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { C, GRADIENT } from '@/lib/theme';
import CardRow from '@/features/cards/CardRow';
import { listCards } from '@/features/cards/actions';
import { getUsage, getSubscription } from '@/features/billing/actions';
import { getAllCardsAnalytics } from '@/features/analytics/actions';

const PLAN_LABELS = { free: 'Free', single: 'Single Card', unlimited: 'Unlimited' };

function initialsOf(card) {
  return `${card.firstName?.[0] || ''}${card.lastName?.[0] || ''}`.toUpperCase();
}

// Shape the database card for CardRow.
function toRow(card) {
  return {
    id: card.id,
    initials: initialsOf(card),
    name: `${card.firstName} ${card.lastName}`.trim(),
    title: [card.jobTitle, card.company].filter(Boolean).join(' - '),
    short: `/${card.slug.toUpperCase()}`,
    url: `/cards/${card.slug}`,
  };
}

export default function DashboardPage() {
  const { data: session } = useSession();
  const userName = session?.user?.name || session?.user?.email?.split('@')[0] || 'User';

  const [cards, setCards] = useState([]);
  const [usage, setUsage] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [totals, setTotals] = useState(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([listCards(), getUsage(), getSubscription(), getAllCardsAnalytics()]).then(
      ([cardsRes, usageRes, subRes, analyticsRes]) => {
        if (!active) return;
        setCards(cardsRes.success ? cardsRes.cards : []);
        setUsage(usageRes.success ? usageRes.usage : null);
        setSubscription(subRes.success ? subRes.subscription : null);
        setTotals(analyticsRes.success ? analyticsRes.totals : null);
        setLoaded(true);
      }
    );
    return () => {
      active = false;
    };
  }, []);

  const planLabel = PLAN_LABELS[usage?.plan] || PLAN_LABELS[subscription?.plan] || 'Free';
  const renewal =
    subscription?.status === 'active' && subscription?.currentPeriodEnd
      ? `renews ${new Date(subscription.currentPeriodEnd).toLocaleDateString()}`
      : null;
  const showUpgrade = usage && usage.plan !== 'unlimited';

  const stats = [
    {
      label: 'Cards',
      value: String(cards.length),
      sub: usage ? `of ${usage.cardsLimit >= 99999 ? 'unlimited' : usage.cardsLimit} on your plan` : null,
    },
    { label: 'Wallet saves', value: totals ? String(totals.totalDownloads) : '-' },
    { label: 'Web views', value: totals ? String(totals.totalViews) : '-' },
  ];

  return (
    <div style={{ padding: 'clamp(24px,3.5vw,40px) clamp(20px,3vw,32px)' }}>
      <div style={{ maxWidth: '1000px' }}>
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '16px',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            marginBottom: '30px',
          }}
        >
          <div>
            <h1
              style={{
                fontWeight: 800,
                fontSize: 'clamp(23px,2.8vw,31px)',
                letterSpacing: '-0.7px',
                color: C.navy,
                margin: '0 0 7px',
              }}
            >
              Welcome back, {userName}
            </h1>
            <p style={{ fontSize: '15px', color: C.body, margin: 0 }}>
              {planLabel} plan{renewal ? ` - ${renewal}` : ''}
            </p>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            <Link
              href="/dashboard/cards/new/edit"
              style={{
                background: GRADIENT,
                color: C.white,
                fontWeight: 600,
                fontSize: '14.5px',
                padding: '12px 20px',
                borderRadius: '10px',
                boxShadow: '0 3px 14px rgba(102,126,234,0.36)',
              }}
            >
              + New Card
            </Link>
            <Link
              href="/dashboard/billing"
              style={{
                background: C.white,
                color: C.navy,
                fontWeight: 600,
                fontSize: '14.5px',
                padding: '12px 20px',
                borderRadius: '10px',
                border: '1px solid ' + C.slate,
              }}
            >
              Upgrade Plan
            </Link>
          </div>
        </div>

        {/* Stats */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: '16px',
            marginBottom: '40px',
          }}
        >
          {stats.map((stat) => (
            <div key={stat.label} style={{ background: C.white, padding: '20px', borderRadius: '12px' }}>
              <p style={{ fontSize: '13px', color: C.slate, margin: '0 0 8px', fontWeight: 500 }}>
                {stat.label}
              </p>
              <p style={{ fontSize: '28px', fontWeight: 700, color: C.navy, margin: 0 }}>
                {stat.value}
              </p>
              {stat.sub && <p style={{ fontSize: '13px', color: C.slate, margin: '6px 0 0' }}>{stat.sub}</p>}
            </div>
          ))}
        </div>

        {/* Upgrade CTA */}
        {showUpgrade && (
          <div
            style={{
              background: C.tintBg,
              padding: '24px',
              borderRadius: '12px',
              marginBottom: '40px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div>
              <h2 style={{ fontSize: '18px', fontWeight: 700, color: C.navy, margin: '0 0 6px' }}>
                Upgrade to Unlimited
              </h2>
              <p style={{ fontSize: '14px', color: C.body, margin: 0 }}>
                Create unlimited business cards and manage them all in one place.
              </p>
            </div>
            <Link
              href="/dashboard/billing"
              style={{
                background: GRADIENT,
                color: 'white',
                padding: '10px 18px',
                borderRadius: '8px',
                fontWeight: 600,
                fontSize: '14px',
                whiteSpace: 'nowrap',
              }}
            >
              Upgrade
            </Link>
          </div>
        )}

        {/* My Cards */}
        <div>
          <h2 style={{ fontSize: '20px', fontWeight: 700, color: C.navy, marginBottom: '16px' }}>
            My Cards
          </h2>
          <div style={{ display: 'grid', gap: '12px' }}>
            {loaded && cards.length === 0 && (
              <p style={{ fontSize: '14px', color: C.body, margin: 0 }}>No cards yet.</p>
            )}
            {cards.map((card) => (
              <CardRow key={card.id} card={toRow(card)} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
