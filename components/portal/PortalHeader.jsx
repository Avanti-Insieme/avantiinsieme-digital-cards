// components/portal/PortalHeader.jsx
// Dashboard header with user info and navigation

'use client';

import { signOut } from 'next-auth/react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import styles from '@/styles/portal-header.module.css';

export default function PortalHeader({ navItems = [] }) {
  const pathname = usePathname();

  const handleSignOut = async () => {
    await signOut({ redirect: true, callbackUrl: '/' });
  };

  return (
    <header className={styles.header}>
      <div className={styles.container}>
        <div className={styles.logo}>
          <Link href="/dashboard">
            <h1>Avanti Cards</h1>
          </Link>
        </div>

        {navItems.length > 0 && (
          <nav className={styles.nav}>
            {navItems.map((item) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`${styles.navLink} ${isActive ? styles.active : ''}`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        )}

        <div className={styles.user}>
          <button 
            onClick={handleSignOut}
            className={styles.signOutBtn}
          >
            Sign Out
          </button>
        </div>
      </div>
    </header>
  );
}
