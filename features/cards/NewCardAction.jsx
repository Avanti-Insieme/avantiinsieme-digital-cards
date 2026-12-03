'use client';

// The "+ New Card" button, or an upgrade prompt once the user has reached
// their plan's card limit. The server still enforces the limit in createCard.
import Link from 'next/link';
import { C, GRADIENT } from '@/lib/theme';

const newCardStyle = {
  background: GRADIENT,
  color: C.white,
  fontWeight: 600,
  fontSize: '14.5px',
  padding: '12px 20px',
  borderRadius: '10px',
  boxShadow: '0 3px 14px rgba(102,126,234,0.36)',
  textDecoration: 'none',
};

const promoStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '14px',
  flexWrap: 'wrap',
  background: C.white,
  border: '1px solid ' + C.line,
  borderRadius: '10px',
  padding: '10px 14px',
  fontSize: '14px',
  color: C.body,
};

const promoLinkStyle = {
  background: GRADIENT,
  color: C.white,
  fontWeight: 600,
  fontSize: '14px',
  padding: '9px 16px',
  borderRadius: '8px',
  textDecoration: 'none',
  whiteSpace: 'nowrap',
};

export default function NewCardAction({ usage }) {
  // Render nothing until usage has loaded, so limited users never see a button that will fail.
  if (!usage) return null;

  const atLimit = usage.cardsUsed >= usage.cardsLimit;

  if (!atLimit) {
    return (
      <Link href="/dashboard/cards/new/edit" style={newCardStyle}>
        + New Card
      </Link>
    );
  }

  const isSingle = usage.plan === 'single';
  return (
    <div style={promoStyle}>
      <span>
        {isSingle
          ? 'Your Single Card plan includes one card.'
          : 'Subscribe to add more cards.'}
      </span>
      <Link href="/dashboard/billing" style={promoLinkStyle}>
        {isSingle ? 'Upgrade to add more cards' : 'View plans'}
      </Link>
    </div>
  );
}
