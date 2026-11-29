// Maps a database card onto the fields the wallet pass builders expect.

export function cardForPass(card) {
  return {
    id: card.id,
    slug: card.slug,
    userId: card.userId,
    name: `${card.firstName} ${card.lastName}`.trim(),
    title: card.jobTitle,
    company: card.company,
    email: card.email,
    phone: card.phone,
    website: card.website,
    address: card.location,
  };
}
