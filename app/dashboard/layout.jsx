// app/dashboard/layout.jsx
// Dashboard layout with navigation

import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import PortalHeader from '@/components/portal/PortalHeader';
import styles from '@/styles/portal.module.css';

export const metadata = {
  title: 'Dashboard | Avanti Cards',
};

export default async function DashboardLayout({ children }) {
  const session = await auth();
  
  if (!session?.user) {
    redirect('/auth/signin');
  }

  const navItems = [
    { label: 'Cards', href: '/dashboard/cards' },
    { label: 'Billing', href: '/dashboard/billing' },
    { label: 'Settings', href: '/dashboard/settings' },
  ];

  return (
    <div className={styles.dashboardLayout}>
      <PortalHeader navItems={navItems} />
      <main className={styles.main}>
        {children}
      </main>
    </div>
  );
}
