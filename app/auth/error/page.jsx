'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

export default function ErrorPage() {
  const searchParams = useSearchParams();
  const error = searchParams.get('error');

  return (
    <div style={{ maxWidth: '500px', margin: '100px auto', textAlign: 'center' }}>
      <h1>Authentication Error</h1>
      <p>{error || 'An error occurred during authentication'}</p>
      <Link href="/auth/signin">← Back to Sign In</Link>
    </div>
  );
}
