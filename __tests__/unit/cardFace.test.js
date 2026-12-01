import { renderToStaticMarkup } from 'react-dom/server';
import CardFace from '@/features/cards/CardFace';

const base = {
  firstName: 'Ada',
  lastName: 'Lovelace',
  jobTitle: 'Engineer',
  company: 'Avanti',
  email: 'ada@example.com',
  slug: 'ada-lovelace',
  themeIndex: 0,
  fontIndex: 0,
  photoUrl: null,
  twitter: 'https://x.com/ada',
};

describe('CardFace', () => {
  it('shows the real name and initials when there is no photo', () => {
    const html = renderToStaticMarkup(<CardFace card={base} />);
    expect(html).toContain('Ada Lovelace');
    expect(html).toContain('>AL<');
    expect(html).not.toContain('<img');
  });

  it('shows the photo when one is set', () => {
    const html = renderToStaticMarkup(<CardFace card={{ ...base, photoUrl: '/api/cards/x/photo?v=1' }} />);
    expect(html).toContain('<img src="/api/cards/x/photo?v=1"');
  });

  it('renders a QR code for a saved card and links socials only when asked', () => {
    const plain = renderToStaticMarkup(<CardFace card={base} />);
    const linked = renderToStaticMarkup(<CardFace card={base} socialLinks />);
    expect(plain).toContain('<svg');
    expect(plain).not.toContain('href="https://x.com/ada"');
    expect(linked).toContain('href="https://x.com/ada"');
  });
});
