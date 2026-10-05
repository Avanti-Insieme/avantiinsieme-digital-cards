'use client';

import { SessionProvider } from 'next-auth/react';
import { Plus_Jakarta_Sans, Inter } from 'next/font/google';
import './globals.css';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

export default function LayoutClient({ children }) {
  return (
    <SessionProvider>
      <a className="skip-link" href="#main">Skip to main content</a>
      {children}
    </SessionProvider>
  );
}
