// app/cards/[slug]/page.jsx
// Public card view - unauthenticated, shareable.
// Only published cards are shown.

import { db } from '@/lib/db';
import { isFeatureEnabled } from '@/features/flags';
import { SITE_URL } from '@/lib/site';
import { CARD_THEMES, CARD_FONTS } from '@/lib/theme';
import { notFound } from 'next/navigation';
import styles from '@/styles/public-card.module.css';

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

  // Get view count
  const viewCount = await db.cardEvent.count({
    where: { cardId: card.id, eventType: 'card_view' },
  });

  const name = fullName(card);
  const showGoogleWallet = isFeatureEnabled('google-wallet');
  const showAppleWallet = isFeatureEnabled('apple-wallet');
  // Only the social profiles the card owner has set are shown.
  const socials = [
    card.twitter && { href: card.twitter, label: 'X', icon: 'fa-brands fa-x-twitter' },
    card.linkedin && { href: card.linkedin, label: 'LinkedIn', icon: 'fa-brands fa-linkedin-in' },
    card.instagram && { href: card.instagram, label: 'Instagram', icon: 'fa-brands fa-instagram' },
  ].filter(Boolean);
  const showWallets = showGoogleWallet || showAppleWallet;
  const theme = CARD_THEMES[card.themeIndex] ?? CARD_THEMES[0];
  const font = CARD_FONTS[card.fontIndex] ?? CARD_FONTS[0];

  return (
    <div className={styles.container}>
      <div
        className={styles.card}
        style={{ background: theme.gradient, color: '#ffffff', fontFamily: font.stack }}
      >
        <div className={styles.header}>
          <h1 className={styles.name}>{name}</h1>
          <p className={styles.title}>{card.jobTitle}</p>
          <p className={styles.company}>{card.company}</p>
          {card.bio && <p className={styles.title}>{card.bio}</p>}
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

          {card.location && (
            <div className={styles.field}>
              <span className={styles.icon}>📍</span>
              <div>
                <p className={styles.label}>Location</p>
                <p className={styles.value}>{card.location}</p>
              </div>
            </div>
          )}
        </div>

        {showWallets && (
          <>
            <div className={styles.divider}></div>
            <div className={styles.actions}>
              {showAppleWallet && (
                <a href={`/api/cards/${card.id}/apple-wallet`} className={styles.button} download>
                  ⌚ Add to Apple Wallet
                </a>
              )}
              {showGoogleWallet && (
                <a href={`/api/cards/${card.id}/google-wallet`} className={styles.button}>
                  🔵 Add to Google Wallet
                </a>
              )}
            </div>
          </>
        )}

        {socials.length > 0 && (
          <div className={styles.sharing}>
            <p className={styles.shareLabel}>Connect:</p>
            <div className={styles.shareButtons}>
              {socials.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.shareBtn}
                  aria-label={social.label}
                >
                  <i className={social.icon} aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        )}

        <div className={styles.sharing}>
          <p className={styles.shareLabel}>Share:</p>
          <div className={styles.shareButtons}>
            <a
              href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`Check out ${name}'s digital card`)}&url=${encodeURIComponent(`${SITE_URL}/cards/${card.slug}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className={styles.shareBtn}
              aria-label="Share on X"
            >
              <i className="fa-brands fa-x-twitter" aria-hidden="true" />
            </a>
            <a
              href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(`${SITE_URL}/cards/${card.slug}`)}`}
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
