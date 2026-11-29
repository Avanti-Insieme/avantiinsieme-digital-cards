// features/flags.js
// Feature switches. Set FEATURE_ENABLE_<NAME>=on or off in the environment.
// - Unset or empty: the feature's default (on, except where noted).
// - Core features cannot be switched off.
// - Anything other than on/off is logged and treated as off.
// Server-side only. Client components get flag results as props from server code.

export const FEATURES = {
  auth: { label: 'Auth', core: true },
  cards: { label: 'Cards', core: true },
  billing: { label: 'Billing', envVar: 'FEATURE_ENABLE_BILLING' },
  'apple-wallet': { label: 'Apple Wallet', envVar: 'FEATURE_ENABLE_APPLE_WALLET' },
  'google-wallet': { label: 'Google Wallet', envVar: 'FEATURE_ENABLE_GOOGLE_WALLET' },
  sharing: { label: 'Public sharing', envVar: 'FEATURE_ENABLE_SHARING' },
  analytics: { label: 'Analytics', envVar: 'FEATURE_ENABLE_ANALYTICS' },
  'dev-faq': { label: 'Dev FAQ', envVar: 'FEATURE_ENABLE_DEV_FAQ', defaultOn: false },
};

export function isFeatureEnabled(id) {
  const feature = FEATURES[id];
  if (!feature) throw new Error(`Unknown feature "${id}"`);
  if (feature.core) return true;

  const raw = process.env[feature.envVar];
  if (raw === undefined || raw.trim() === '') return feature.defaultOn ?? true;

  const value = raw.trim().toLowerCase();
  if (value === 'on') return true;
  if (value === 'off') return false;

  console.error(`${feature.envVar} must be "on" or "off" (got "${raw}"). Treating ${id} as off.`);
  return false;
}
