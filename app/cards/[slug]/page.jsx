// app/cards/[slug]/page.jsx
// Public card view - unauthenticated, shareable. Only published cards are shown.
// Uses the same card design as the editor preview.

import { db } from '@/lib/db';
import { isFeatureEnabled } from '@/features/flags';
import { SITE_URL } from '@/lib/site';
import CardFace, { actionStyle } from '@/features/cards/CardFace';
import { notFound } from 'next/navigation';
import styles from '@/styles/public-card.module.css';

const column = { width: '100%', maxWidth: '420px', margin: '0 auto', boxSizing: 'border-box' };

function fullName(card) {
  return `${card.firstName} ${card.lastName}`.trim();
}

export async function generateMetadata({ params }) {
  if (!isFeatureEnabled('sharing')) return { title: 'Card Not Found' };
  const { slug } = await params;
  const card = await db.card.findUnique({
    where: { slug },
    select: { firstName: true, lastName: true, jobTitle: true, company: true, isPublished: true },
  });

  if (!card || !card.isPublished) {
    return { title: 'Card Not Found' };
  }

  const name = fullName(card);
  return {
    title: `${name}'s Digital Business Card | Avanti`,
    description: `${card.jobTitle} at ${card.company}. View contact info and add to wallet.`,
    openGraph: {
      title: `${name}'s Business Card`,
      description: `${card.jobTitle} - ${card.company}`,
      url: `${SITE_URL}/cards/${slug}`,
      type: 'profile',
    },
  };
}

export default async function PublicCardPage({ params }) {
  if (!isFeatureEnabled('sharing')) notFound();
  const { slug } = await params;
  const card = await db.card.findUnique({ where: { slug } });

  if (!card || !card.isPublished) {
    notFound();
  }

  // Log view event
  await db.cardEvent.create({
    data: {
      cardId: card.id,
      eventType: 'card_view',
      referrer: 'direct',
    },
  });

  const viewCount = await db.cardEvent.count({
    where: { cardId: card.id, eventType: 'card_view' },
  });

  const name = fullName(card);
  const cardUrl = `${SITE_URL}/cards/${card.slug}`;
  const showGoogleWallet = isFeatureEnabled('google-wallet');
  const showAppleWallet = isFeatureEnabled('apple-wallet');

  const actions = (
    <>
      {showAppleWallet && (
        <a href={`/api/cards/${card.id}/apple-wallet`} download style={actionStyle('apple')}>
          <i className="fa-brands fa-apple" aria-hidden="true" />
          Add to Apple Wallet
        </a>
      )}
      {showGoogleWallet && (
        <a href={`/api/cards/${card.id}/google-wallet`} style={actionStyle('google')}>
          <i className="fa-brands fa-google" aria-hidden="true" />
          Add to Google Wallet
        </a>
      )}
      <a href={`/api/cards/${card.id}/vcard`} style={actionStyle('contacts')}>
        <i className="fa-solid fa-address-book" aria-hidden="true" />
        Save to Contacts
      </a>
    </>
  );

  return (
    <div className={styles.container}>
      <div style={column}>
        <CardFace card={card} siteUrl={SITE_URL} socialLinks actions={actions} />

        <div className={styles.sharing} style={{ marginTop: '20px' }}>
          <p className={styles.shareLabel}>Share:</p>
          <div className={styles.shareButtons}>
            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`Check out ${name}'s digital card`)}&url=${encodeURIComponent(cardUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.shareBtn}
              aria-label="Share on X"
            >
              <i className="fa-brands fa-x-twitter" aria-hidden="true" />
            </a>
            <a
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(cardUrl)}`}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.shareBtn}
              aria-label="Share on LinkedIn"
            >
              <i className="fa-brands fa-linkedin-in" aria-hidden="true" />
            </a>
          </div>
        </div>

        <p className={styles.viewCount}>
          👁️ {viewCount} {viewCount === 1 ? 'view' : 'views'}
        </p>
      </div>

      <div className={styles.footer}>
        <p>Create your own digital card at Avanti Cards</p>
      </div>
    </div>
  );
}
