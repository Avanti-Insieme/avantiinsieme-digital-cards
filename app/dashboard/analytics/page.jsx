// Route entry for analytics. Feature flag: FEATURE_ENABLE_ANALYTICS
import { notFound } from 'next/navigation';
import { isFeatureEnabled } from '@/features/flags';
import AnalyticsDashboard from '@/features/analytics/AnalyticsDashboard';

export default function Page() {
  if (!isFeatureEnabled('analytics')) notFound();
  return <AnalyticsDashboard />;
}
