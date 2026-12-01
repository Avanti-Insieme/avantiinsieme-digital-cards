jest.mock('@/lib/db', () => ({ db: {} }));

const { buildVCard } = require('@/features/cards/vcard');

describe('buildVCard', () => {
  const card = {
    firstName: 'Ada',
    lastName: 'Lovelace',
    jobTitle: 'Engineer, Analyst',
    company: 'Avanti; Insieme',
    email: 'ada@example.com',
    phone: '+1 555 0100',
    website: 'https://example.com',
    location: 'Halifax',
    bio: 'Line one\nline two',
    slug: 'ada-lovelace',
  };

  it('writes a vCard 3.0 block with escaped values', () => {
    const out = buildVCard(card);
    expect(out.startsWith('BEGIN:VCARD\r\nVERSION:3.0\r\n')).toBe(true);
    expect(out).toContain('FN:Ada Lovelace');
    expect(out).toContain('N:Lovelace;Ada;;;');
    expect(out).toContain('TITLE:Engineer\\, Analyst');
    expect(out).toContain('ORG:Avanti\\; Insieme');
    expect(out).toContain('NOTE:Line one\\nline two');
    expect(out).toContain('URL;TYPE=CARD:');
    expect(out.trimEnd().endsWith('END:VCARD')).toBe(true);
  });

  it('omits empty optional fields', () => {
    const out = buildVCard({ firstName: 'A', lastName: 'B', slug: 'ab' });
    expect(out).not.toContain('TEL');
    expect(out).not.toContain('EMAIL');
    expect(out).not.toContain('ORG');
  });
});
