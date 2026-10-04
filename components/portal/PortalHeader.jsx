'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useSession, signOut } from 'next-auth/react';
import { C, GRADIENT } from '@/lib/theme';
import { USER_MENU } from '@/lib/content';

const iconBtn = {
  width: '40px',
  height: '40px',
  borderRadius: '9px',
  border: '1px solid ' + C.line,
  background: C.white,
  cursor: 'pointer',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};

export default function PortalHeader() {
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  
  const initials = session?.user?.name
    ?.split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase() || session?.user?.email?.[0]?.toUpperCase() || '?';

  return (
    <header
      style={{
        background: C.white,
        borderBottom: '1px solid ' + C.line,
        position: 'sticky',
        top: 0,
        zIndex: 40,
      }}
    >
      <div
        style={{
          padding: '0 clamp(20px,3vw,32px)',
          height: '66px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '16px',
        }}
      >
        <Link href="/dashboard" style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <span
            aria-hidden="true"
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '9px',
              background: GRADIENT,
            }}
          />
          <span style={{ fontSize: '16px', fontWeight: 700, color: C.navy }}>Avanti Cards</span>
        </Link>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', position: 'relative' }}>
          <button
            onClick={() => setOpen(!open)}
            style={{
              ...iconBtn,
              background: GRADIENT,
              color: 'white',
              fontWeight: 700,
            }}
          >
            {initials}
          </button>

          {open && (
            <div
              style={{
                position: 'absolute',
                top: '100%',
                right: 0,
                marginTop: '8px',
                background: C.white,
                border: '1px solid ' + C.line,
                borderRadius: '10px',
                boxShadow: '0 8px 24px rgba(0,0,0,0.1)',
                minWidth: '200px',
                zIndex: 50,
              }}
            >
              <div style={{ padding: '12px 16px', borderBottom: '1px solid ' + C.line }}>
                <p style={{ fontSize: '13px', color: C.slate, margin: '0 0 4px' }}>Signed in as</p>
                <p style={{ fontSize: '14px', fontWeight: 600, color: C.navy, margin: 0 }}>
                  {session?.user?.email}
                </p>
              </div>
              {USER_MENU.map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  style={{
                    display: 'block',
                    padding: '12px 16px',
                    color: C.body,
                    fontSize: '14px',
                    borderBottom: '1px solid ' + C.line,
                  }}
                >
                  {item.label}
                </Link>
              ))}
              <button
                onClick={() => signOut()}
                style={{
                  width: '100%',
                  padding: '12px 16px',
                  background: 'none',
                  border: 'none',
                  color: '#c33',
                  fontSize: '14px',
                  textAlign: 'left',
                  cursor: 'pointer',
                  fontWeight: 500,
                }}
              >
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
