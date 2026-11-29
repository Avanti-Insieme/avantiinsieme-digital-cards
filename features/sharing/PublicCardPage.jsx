// app/cards/[slug]/page.jsx
// Public card view - unauthenticated, shareable

import { db } from '@/lib/db';
import { isFeatureEnabled } from '@/features/flags';
import { notFound } from 'next/navigation';
import styles from '@/styles/public-card.module.css';

export async function generateMetadata({ params }) {
  if (!isFeatureEnabled('sharing')) return { title: 'Card Not Found' };
  const { slug } = await params;
  const card = await db.card.findUnique({
    where: { slug: slug },
    select: { name, title, company, email, bgColor, fgColor },
  });

  if (!card) {
    return { title: 'Card Not Found' };
  }

  return {
    title: `${card.name}'s Digital Business Card | Avanti`,
    description: `${card.title} at ${card.company}. View contact info and add to wallet.`,
    openGraph: {
      title: `${card.name}'s Business Card`,
      description: `${card.title} - ${card.company}`,
      url: `https://avanti.cards/${slug}`,
      type: 'profile',
    },
  };
}

export default async function PublicCardPage({ params }) {
  if (!isFeatureEnabled('sharing')) notFound();
  const { slug } = await params;
  const card = await db.card.findUnique({
    where: { slug: slug },
  });

  if (!card) {
    notFound();
  }

  // Log view event
  await db.cardEvents.create({
    data: {
      cardId: card.id,
      eventType: 'card_view',
      referrer: 'direct',
    },
  });

  // Get view count
  const viewCount = await db.cardEvents.count({
    where: { cardId: card.id, eventType: 'card_view' },
  });

  return (
    <div className={styles.container}>
      <div 
        className={styles.card}
        style={{
          backgroundColor: card.bgColor || '#336fcc',
          color: card.fgColor || '#ffffff',
        }}
      >
        <div className={styles.header}>
          <h1 className={styles.name}>{card.name}</h1>
          <p className={styles.title}>{card.title || 'Professional'}</p>
          <p className={styles.company}>{card.company || 'Avanti'}</p>
        </div>

        <div className={styles.divider}></div>

        <div className={styles.contact}>
          <div className={styles.field}>
            <span className={styles.icon}>✉️</span>
            <div>
              <p className={styles.label}>Email</p>
              <a href={`mailto:${card.email}`} className={styles.value}>
                {card.email}
              </a>
            </div>
          </div>

          {card.phone && (
            <div className={styles.field}>
              <span className={styles.icon}>📱</span>
              <div>
                <p className={styles.label}>Phone</p>
                <a href={`tel:${card.phone}`} className={styles.value}>
                  {card.phone}
                </a>
              </div>
            </div>
          )}

          {card.website && (
            <div className={styles.field}>
              <span className={styles.icon}>🌐</span>
              <div>
                <p className={styles.label}>Website</p>
                <a href={card.website} target="_blank" rel="noopener noreferrer" className={styles.value}>
                  {card.website}
                </a>
              </div>
            </div>
          )}

          {card.address && (
            <div className={styles.field}>
              <span className={styles.icon}>📍</span>
              <div>
                <p className={styles.label}>Address</p>
                <p className={styles.value}>{card.address}</p>
              </div>
            </div>
          )}
        </div>

        <div className={styles.divider}></div>

        <div className={styles.actions}>
          <a 
            href={`/api/cards/${card.id}/apple-wallet`}
            className={styles.button}
            download
          >
            ⌚ Add to Apple Wallet
          </a>
          <button 
            onClick={() => window.location.href = `/api/cards/${card.id}/google-wallet`}
            className={styles.button}
          >
            🔵 Add to Google Wallet
          </button>
        </div>

        <div className={styles.sharing}>
          <p className={styles.shareLabel}>Share:</p>
          <div className={styles.shareButtons}>
            <a 
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`Check out ${card.name}'s digital card`)}&url=https://avanti.cards/${card.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.shareBtn}
            >
              𝕏
            </a>
            <a 
              href={`https://www.linkedin.com/sharing/share-offsite/?url=https://avanti.cards/${card.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.shareBtn}
            >
              in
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
