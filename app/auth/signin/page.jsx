'use client';

import { Suspense, useState } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { C } from '@/lib/theme';

const inputStyle = {
  width: '100%',
  padding: '12px 16px',
  border: '1px solid #ccc',
  borderRadius: 8,
  marginBottom: 16,
  fontSize: 16,
  fontFamily: 'inherit',
  boxSizing: 'border-box',
};

const buttonStyle = (disabled, primary) => ({
  width: '100%',
  padding: '12px 20px',
  background: primary ? (disabled ? '#ccc' : '#667eea') : 'white',
  color: primary ? 'white' : '#667eea',
  border: primary ? 'none' : '1px solid #667eea',
  borderRadius: 8,
  fontWeight: 600,
  fontSize: 16,
  cursor: disabled ? 'not-allowed' : 'pointer',
  marginTop: primary ? 0 : 12,
});

function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  // Email + password (development test login; only registered outside production)
  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    try {
      const result = await signIn('credentials', {
        email,
        password,
        redirect: false,
        callbackUrl,
      });
      if (result?.error) {
        setError('Invalid email or password.');
        setIsLoading(false);
        return;
      }
      router.push(callbackUrl);
      router.refresh();
    } catch (err) {
      setError('An error occurred. Please try again.');
      setIsLoading(false);
    }
  };

  // Magic link by email
  const handleMagicLink = async () => {
    setIsLoading(true);
    setError('');
    try {
      const result = await signIn('resend', {
        email,
        redirect: false,
        callbackUrl,
      });
      if (result?.error) {
        setError('Failed to send sign-in email. Please try again.');
        setIsLoading(false);
        return;
      }
      router.push('/auth/verify');
    } catch (err) {
      setError('An error occurred. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <main style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', background: C.tintBg }}>
      <div id="main" style={{ maxWidth: 400, width: '100%', padding: '40px 20px' }}>
        <div style={{ background: 'white', borderRadius: 12, padding: 40, boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
          <h1 style={{ fontSize: 28, fontWeight: 700, color: C.navy, marginBottom: 8 }}>
            Sign in to Avanti Cards
          </h1>
          <p style={{ fontSize: 14, color: C.slate, marginBottom: 32 }}>
            Sign in with your password, or get a magic link by email.
          </p>

          {error && (
            <div style={{ background: '#fee', color: '#c33', padding: 12, borderRadius: 8, marginBottom: 24, fontSize: 14 }}>
              {error}
            </div>
          )}

          <form onSubmit={handlePasswordSubmit}>
            <label htmlFor="email" style={{ display: 'block', marginBottom: 8, fontSize: 14, fontWeight: 500, color: C.navy }}>
              Email address
            </label>
            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={isLoading}
              style={inputStyle}
            />

            <label htmlFor="password" style={{ display: 'block', marginBottom: 8, fontSize: 14, fontWeight: 500, color: C.navy }}>
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              style={inputStyle}
            />

            <button type="submit" disabled={isLoading || !password} style={buttonStyle(isLoading || !password, true)}>
              {isLoading ? 'Signing in...' : 'Sign in with password'}
            </button>
          </form>

          <button type="button" onClick={handleMagicLink} disabled={isLoading || !email} style={buttonStyle(isLoading || !email, false)}>
            Email me a sign-in link
          </button>
        </div>
      </div>
    </main>
  );
}

export default function SignIn() {
  return (
    <Suspense fallback={null}>
      <SignInForm />
    </Suspense>
  );
}
