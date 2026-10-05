'use client';

import { SessionProvider } from 'next-auth/react';
import './globals.css';

export default function LayoutClient({ children }) {
  return (
    <SessionProvider>
      {children}
    </SessionProvider>
  );
}
