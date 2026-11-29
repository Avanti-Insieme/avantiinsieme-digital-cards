// Renders docs/FAQ.md as a page. Feature flag: FEATURE_ENABLE_DEV_FAQ (default off)
import { notFound } from 'next/navigation';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import Markdown from 'react-markdown';
import { isFeatureEnabled } from '@/features/flags';

export default async function FaqPage() {
  if (!isFeatureEnabled('dev-faq')) notFound();

  const markdown = await readFile(path.join(process.cwd(), 'docs', 'FAQ.md'), 'utf8');

  return (
    <main style={{ maxWidth: 820, margin: '0 auto', padding: '40px 20px', lineHeight: 1.6 }}>
      <Markdown>{markdown}</Markdown>
    </main>
  );
}
