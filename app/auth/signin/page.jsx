'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { C } from '@/lib/theme';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');

    try {
      const result = await signIn('resend', {
        email,
        redirect: true,
        callbackUrl,
      });

      if (result?.ok) {
        router.push('/auth/verify');
      } else {
        setError('Failed to send sign-in email. Please try again.');
        setIsLoading(false);
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <main style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: C.tintBg }}>
      <div id="main" style={{ maxWidth: 400, width: '100%', padding: '40px 20px' }}>
        <div style={{ background: 'white', borderRadius: 12, padding: 40, boxShadow: `0 4px 6px rgba(0,0,0,0.1)` }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: C.navy, marginBottom: 8 }}>
            Sign in to Avanti Cards
          </h1>
          <p style={{ fontSize: 14, color: C.slate, marginBottom: 32 }}>
            Enter your email to get a magic sign-in link
          </p>

          {error && (
            <div style={{
              background: '#fee',
              color: '#c33',
              padding: 12,
              borderRadius: 8,
              marginBottom: 24,
              fontSize: 14,
            }}>
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <label style={{ display: 'block', marginBottom: 8, fontSize: 14, fontWeight: 500, color: C.navy }}>
              Email address
            </label>
            <input
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isLoading}
              style={{
                width: '100%',
                padding: '12px 16px',
                border: `1px solid ${C.slate}`,
                borderRadius: 8,
                marginBottom: 24,
                fontSize: 16,
                fontFamily: 'inherit',
              }}
            />

            <button
              type="submit"
              disabled={isLoading}
              style={{
                width: '100%',
                padding: '12px 20px',
                background: isLoading ? '#ccc' : '#667eea',
                color: 'white',
                border: 'none',
                borderRadius: 8,
                fontWeight: 600,
                fontSize: 16,
                cursor: isLoading ? 'not-allowed' : 'pointer',
                opacity: isLoading ? 0.6 : 1,
              }}
            >
              {isLoading ? 'Sending...' : 'Sign In'}
            </button>
          </form>

          <p style={{ fontSize: 12, color: C.slate, marginTop: 24, textAlign: 'center' }}>
            We'll send you a link to sign in via email.
          </p>
        </div>
      </div>
    </main>
  );
}
