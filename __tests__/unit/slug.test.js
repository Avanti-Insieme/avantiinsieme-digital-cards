import { slugify } from '@/features/cards/slug';

describe('slugify', () => {
  it('joins a name with hyphens, lowercased', () => {
    expect(slugify('John Doe')).toBe('john-doe');
  });

  it('removes accents', () => {
    expect(slugify('José Núñez')).toBe('jose-nunez');
  });

  it('turns punctuation into single hyphens', () => {
    expect(slugify("Mary-Jane O'Neil")).toBe('mary-jane-o-neil');
  });

  it('pads very short names so they pass the 3-character minimum', () => {
    expect(slugify('Al')).toBe('al-card');
    expect(slugify('!!')).toBe('card');
  });

  it('keeps the result at 40 characters or fewer', () => {
    expect(slugify('a'.repeat(60)).length).toBeLessThanOrEqual(40);
  });
});
