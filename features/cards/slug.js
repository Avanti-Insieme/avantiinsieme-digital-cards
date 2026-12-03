// Turns a name into a URL-safe card address: "José Núñez" -> "jose-nunez".
// Keeps only a-z, 0-9 and single hyphens, at most 40 characters.
export function slugify(text) {
  const ascii = String(text || '')
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
  const base = ascii
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/, '');

  if (base.length >= 3) return base;
  return base ? `${base}-card` : 'card';
}
