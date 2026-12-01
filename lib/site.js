// lib/site.js
// The public site address. Set APP_URL on the server to override (for example for staging).

export const DEFAULT_SITE_URL = 'https://cards.avantiinsieme.ca';
export const SITE_URL = (process.env.APP_URL || DEFAULT_SITE_URL).replace(/\/$/, '');
export const SITE_HOST = new URL(SITE_URL).host;
