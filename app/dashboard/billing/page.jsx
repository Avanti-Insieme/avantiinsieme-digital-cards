// Route entry for billing. Feature flag: FEATURE_ENABLE_BILLING
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { isFeatureEnabled } from '@/features/flags';
import BillingPage from '@/features/billing/BillingPage';

export default function Page() {
  if (!isFeatureEnabled('billing')) notFound();
  return (
    <Suspense fallback={null}>
      <BillingPage />
    </Suspense>
  );
}
