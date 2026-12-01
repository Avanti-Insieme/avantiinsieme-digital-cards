// Display helpers for cards. Field names match the database.

export function initialsOf(card) {
  const a = (card.firstName || '').trim().charAt(0);
  const b = (card.lastName || '').trim().charAt(0);
  return (a + b).toUpperCase() || '?';
}

export function fullNameOf(card) {
  return `${card.firstName || ''} ${card.lastName || ''}`.trim() || 'Your name';
}

export function cardPathOf(card) {
  return `/cards/${card.slug || 'your-name'}`;
}

export function socialsOf(card) {
  const out = [];
  if ((card.linkedin || '').trim()) out.push({ label: 'LinkedIn', icon: 'fa-brands fa-linkedin-in', href: card.linkedin });
  if ((card.twitter || '').trim()) out.push({ label: 'X', icon: 'fa-brands fa-x-twitter', href: card.twitter });
  if ((card.instagram || '').trim()) out.push({ label: 'Instagram', icon: 'fa-brands fa-instagram', href: card.instagram });
  return out;
}
