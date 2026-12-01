// features/cards/CardFace.jsx
// The card design used by the editor preview and the public page.
// Presentational only: the public page passes real actions, the preview passes none.

import QRCode from 'qrcode';
import { C, CARD_THEMES, CARD_FONTS } from '@/lib/theme';
import { DEFAULT_SITE_URL } from '@/lib/site';
import { initialsOf, fullNameOf, cardPathOf, socialsOf } from './card';

export function actionStyle(variant) {
  const base = {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    width: '100%',
    boxSizing: 'border-box',
    fontFamily: 'inherit',
    fontWeight: 600,
    fontSize: '14.5px',
    padding: '13px',
    borderRadius: '10px',
    cursor: 'pointer',
    textDecoration: 'none',
  };
  if (variant === 'apple') return { ...base, background: '#000000', color: C.white, border: 'none' };
  if (variant === 'google') return { ...base, background: C.white, color: C.navy, border: '1.5px solid ' + C.lineStrong };
  return { ...base, background: C.teal, color: C.white, border: 'none' };
}

const contactRow = { display: 'flex', alignItems: 'center', gap: '12px' };
const contactIcon = { flex: '0 0 15px', width: '15px', textAlign: 'center', color: C.teal, fontSize: '13px' };
const contactText = { fontSize: '14.5px', color: C.bodyStrong, overflow: 'hidden', textOverflow: 'ellipsis', wordBreak: 'break-word' };

function QrCode({ text }) {
  const qr = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const size = qr.modules.size;
  const bits = qr.modules.data;
  let d = '';
  for (let i = 0; i < bits.length; i++) {
    if (bits[i]) d += `M${i % size} ${Math.floor(i / size)}h1v1h-1z`;
  }
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width="56" height="56" role="img" aria-label="QR code to this card" shapeRendering="crispEdges">
      <path d={d} fill={C.navy} />
    </svg>
  );
}

export default function CardFace({ card, actions, siteUrl = DEFAULT_SITE_URL, socialLinks = false }) {
  const theme = CARD_THEMES[card.themeIndex] ?? CARD_THEMES[0];
  const font = CARD_FONTS[card.fontIndex] ?? CARD_FONTS[0];
  const socials = socialsOf(card);
  const path = cardPathOf(card);
  const shownUrl = `${siteUrl.replace(/^https?:\/\//, '')}${path}`;

  const contacts = [
    card.phone && { icon: 'fa-solid fa-phone', text: card.phone },
    card.email && { icon: 'fa-solid fa-envelope', text: card.email },
    card.website && { icon: 'fa-solid fa-globe', text: card.website },
    card.location && { icon: 'fa-solid fa-location-dot', text: card.location },
  ].filter(Boolean);

  return (
    <div
      style={{
        width: '100%',
        boxSizing: 'border-box',
        background: C.white,
        border: '1px solid ' + C.line,
        borderRadius: '20px',
        overflow: 'hidden',
        boxShadow: '0 14px 40px rgba(17,37,65,0.12)',
      }}
    >
      <div aria-hidden="true" style={{ height: '96px', background: theme.gradient }} />

      <div style={{ padding: '0 24px 26px' }}>
        <div
          style={{
            width: '78px',
            height: '78px',
            boxSizing: 'border-box',
            borderRadius: '50%',
            background: '#dfe6ea',
            border: '4px solid ' + C.white,
            marginTop: '-39px',
            overflow: 'hidden',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'var(--font-jakarta), sans-serif',
            fontWeight: 800,
            fontSize: '25px',
            color: '#5c7480',
          }}
        >
          {card.photoUrl ? (
            <img src={card.photoUrl} alt={fullNameOf(card)} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            initialsOf(card)
          )}
        </div>

        <h2
          style={{
            fontFamily: font.stack,
            fontWeight: 800,
            fontSize: '24px',
            letterSpacing: '-0.6px',
            color: C.navy,
            margin: '16px 0 5px',
          }}
        >
          {fullNameOf(card)}
        </h2>
        {card.jobTitle && <p style={{ fontSize: '14.5px', color: C.body, margin: '0 0 3px', fontWeight: 500 }}>{card.jobTitle}</p>}
        {card.company && <p style={{ fontSize: '14.5px', color: C.body, margin: 0 }}>{card.company}</p>}
        {card.bio && <p style={{ fontSize: '14.5px', lineHeight: 1.6, color: C.bodyStrong, margin: '16px 0 0' }}>{card.bio}</p>}

        {contacts.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '13px', marginTop: '22px', paddingTop: '20px', borderTop: '1px solid ' + C.line }}>
            {contacts.map((row) => (
              <div key={row.icon} style={contactRow}>
                <i className={row.icon} aria-hidden="true" style={contactIcon} />
                <span style={contactText}>{row.text}</span>
              </div>
            ))}
          </div>
        )}

        {socials.length > 0 && (
          <div style={{ display: 'flex', gap: '9px', marginTop: '22px' }}>
            {socials.map((s) => {
              const inner = <i className={s.icon} aria-hidden="true" style={{ color: C.teal, fontSize: '15px' }} />;
              const boxStyle = {
                width: '38px',
                height: '38px',
                borderRadius: '9px',
                background: C.tintBg,
                border: '1px solid #e0e8ec',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                textDecoration: 'none',
              };
              return socialLinks ? (
                <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.label} style={boxStyle}>
                  {inner}
                </a>
              ) : (
                <span key={s.label} aria-hidden="true" style={boxStyle}>
                  {inner}
                </span>
              );
            })}
          </div>
        )}

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            marginTop: '24px',
            paddingTop: '22px',
            borderTop: '1px solid ' + C.line,
          }}
        >
          <div
            style={{
              flex: '0 0 72px',
              width: '72px',
              height: '72px',
              boxSizing: 'border-box',
              padding: '8px',
              borderRadius: '12px',
              background: C.appBg,
              border: '1px solid ' + C.line,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {card.slug ? (
              <QrCode text={`https://${shownUrl}`} />
            ) : (
              <i className="fa-solid fa-qrcode" aria-hidden="true" style={{ color: C.navy, fontSize: '38px' }} />
            )}
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '13.5px', fontWeight: 600, color: C.navy }}>Scan to save</div>
            <div style={{ fontSize: '12.5px', color: C.body, marginTop: '3px', fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {shownUrl}
            </div>
          </div>
        </div>

        {actions && <div style={{ display: 'flex', flexDirection: 'column', gap: '9px', marginTop: '22px' }}>{actions}</div>}
      </div>
    </div>
  );
}
