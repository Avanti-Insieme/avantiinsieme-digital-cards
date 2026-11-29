// features/nav.js
// Dashboard navigation. Each item names the feature it belongs to.
// Items for disabled features are hidden.

import { isFeatureEnabled } from './flags';

const DASHBOARD_NAV = [
  { label: 'Cards', href: '/dashboard/cards', feature: 'cards' },
  { label: 'Analytics', href: '/dashboard/analytics', feature: 'analytics' },
  { label: 'Billing', href: '/dashboard/billing', feature: 'billing' },
  { label: 'Settings', href: '/dashboard/settings', feature: 'auth' },
];

export function getDashboardNav() {
  return DASHBOARD_NAV
    .filter((item) => isFeatureEnabled(item.feature))
    .map(({ label, href }) => ({ label, href }));
}
