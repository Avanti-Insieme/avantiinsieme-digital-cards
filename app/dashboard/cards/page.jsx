'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { listCards } from '@/features/cards/actions';
import { C, GRADIENT } from '@/lib/theme';
import CardRow from '@/features/cards/CardRow';
import { toCardRow } from '@/features/cards/toCardRow';

export default function CardsPage() {
  const { data: session } = useSession();
  const [cards, setCards] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    loadCards();
  }, []);

  async function loadCards() {
    try {
      const result = await listCards();
      if (result.success) {
        setCards(result.cards);
      } else {
        setError(result.error);
      }
    } catch (err) {
      setError('Failed to load cards');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div style={{ padding: 'clamp(24px,3.5vw,40px) clamp(20px,3vw,32px)' }}>
      <div style={{ maxWidth: '1000px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
          <h1 style={{ fontSize: 'clamp(23px,2.8vw,31px)', fontWeight: 800, color: C.navy, margin: 0 }}>
            My Cards
          </h1>
          <Link
            href="/dashboard/cards/new/edit"
            style={{
              background: GRADIENT,
              color: 'white',
              padding: '12px 20px',
              borderRadius: '10px',
              fontWeight: 600,
              fontSize: '14px',
              textDecoration: 'none',
            }}
          >
            + New Card
          </Link>
        </div>

        {error && (
          <div style={{ background: '#fee', color: '#c33', padding: '16px', borderRadius: '8px', marginBottom: '20px' }}>
            {error}
          </div>
        )}

        {isLoading ? (
          <p style={{ color: C.slate }}>Loading cards...</p>
        ) : cards.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <p style={{ fontSize: '16px', color: C.body, marginBottom: '20px' }}>
              You haven't created any cards yet.
            </p>
            <Link
              href="/dashboard/cards/new/edit"
              style={{
                background: GRADIENT,
                color: 'white',
                padding: '12px 24px',
                borderRadius: '10px',
                fontWeight: 600,
                textDecoration: 'none',
                display: 'inline-block',
              }}
            >
              Create Your First Card
            </Link>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '12px' }}>
            {cards.map((card) => (
              <CardRow key={card.id} card={toCardRow(card)} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
