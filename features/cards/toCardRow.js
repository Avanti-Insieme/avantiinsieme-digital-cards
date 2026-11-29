// Shapes a database card for CardRow.

function initialsOf(card) {
  return `${card.firstName?.[0] || ''}${card.lastName?.[0] || ''}`.toUpperCase();
}

export function toCardRow(card) {
  return {
    id: card.id,
    initials: initialsOf(card),
    name: `${card.firstName} ${card.lastName}`.trim(),
    title: [card.jobTitle, card.company].filter(Boolean).join(' - '),
    short: `/${card.slug.toUpperCase()}`,
    url: `/cards/${card.slug}`,
  };
}
