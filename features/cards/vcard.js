// "Save to Contacts": builds a vCard 3.0 file for a published card.
import { db } from '@/lib/db';
import { SITE_URL } from '@/lib/site';

function escapeValue(value) {
  return String(value ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

export function buildVCard(card) {
  const fullName = `${card.firstName} ${card.lastName}`.trim();
  const lines = [
    'BEGIN:VCARD',
    'VERSION:3.0',
    `N:${escapeValue(card.lastName)};${escapeValue(card.firstName)};;;`,
    `FN:${escapeValue(fullName)}`,
  ];
  if (card.company) lines.push(`ORG:${escapeValue(card.company)}`);
  if (card.jobTitle) lines.push(`TITLE:${escapeValue(card.jobTitle)}`);
  if (card.phone) lines.push(`TEL;TYPE=WORK,VOICE:${escapeValue(card.phone)}`);
  if (card.email) lines.push(`EMAIL;TYPE=WORK:${escapeValue(card.email)}`);
  if (card.website) lines.push(`URL;TYPE=WORK:${escapeValue(card.website)}`);
  if (card.location) lines.push(`ADR;TYPE=WORK:;;${escapeValue(card.location)};;;;`);
  if (card.bio) lines.push(`NOTE:${escapeValue(card.bio)}`);
  lines.push(`URL;TYPE=CARD:${escapeValue(`${SITE_URL}/cards/${card.slug}`)}`);
  lines.push('END:VCARD');
  return lines.join('\r\n') + '\r\n';
}

export async function handleVCardGet(request, { params }) {
  const { id } = await params;
  const card = await db.card.findUnique({ where: { id } });
  if (!card || !card.isPublished) return new Response('Not found', { status: 404 });

  return new Response(buildVCard(card), {
    headers: {
      'Content-Type': 'text/vcard; charset=utf-8',
      'Content-Disposition': `attachment; filename="${card.slug}.vcf"`,
      'Cache-Control': 'public, max-age=300',
    },
  });
}
