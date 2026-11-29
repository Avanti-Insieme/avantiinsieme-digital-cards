// Route entry for the dev FAQ. Feature flag: FEATURE_ENABLE_DEV_FAQ (default off)
import FaqPage from '@/features/dev-faq/FaqPage';

// Read the flag per request, not at build time
export const dynamic = 'force-dynamic';
export const metadata = { title: 'Dev FAQ - Avanti Cards' };

export default FaqPage;
