// lib/site.js
// The public site address. Set APP_URL to override (for example for staging).

export const SITE_URL = (process.env.APP_URL || 'https://cards.avantiinsieme.ca').replace(/\/$/, '');
export const SITE_HOST = new URL(SITE_URL).host;
