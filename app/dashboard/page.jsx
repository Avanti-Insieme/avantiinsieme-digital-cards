'use client';

import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { C, GRADIENT } from '@/lib/theme';
import { PORTAL_STATS, MY_CARDS, PLANS } from '@/lib/content';
import CardRow from '@/components/portal/CardRow';

export const metadata = { title: 'Dashboard - Avanti Cards' };

export default function DashboardPage() {
  const { data: session } = useSession();
  const unlimited = PLANS.find((p) => p.id === 'unlimited');
  const userName = session?.user?.name || session?.user?.email?.split('@')[0] || 'User';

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
            <p style={{ fontSize: '15px', color: C.body, margin: 0 }}>Single Card plan - renews Sept 14, 2026</p>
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
          {PORTAL_STATS.map((stat) => (
            <div key={stat.label} style={{ background: C.white, padding: '20px', borderRadius: '12px' }}>
              <p style={{ fontSize: '13px', color: C.slate, margin: '0 0 8px', fontWeight: 500 }}>
                {stat.label}
              </p>
              <p style={{ fontSize: '28px', fontWeight: 700, color: C.navy, margin: 0 }}>
                {stat.value}
              </p>
            </div>
          ))}
        </div>

        {/* Upgrade CTA */}
        {unlimited && (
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
            {MY_CARDS.map((card) => (
              <CardRow key={card.id} card={card} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
