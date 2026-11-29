'use client';

import { Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

function ErrorDetails() {
  const searchParams = useSearchParams();
  const error = searchParams.get('error');

  return <p>{error || 'An error occurred during authentication'}</p>;
}

export default function ErrorPage() {
  return (
    <div style={{ maxWidth: '500px', margin: '100px auto', textAlign: 'center' }}>
      <h1>Authentication Error</h1>
      <Suspense fallback={null}>
        <ErrorDetails />
      </Suspense>
      <Link href="/auth/signin">← Back to Sign In</Link>
    </div>
  );
}
