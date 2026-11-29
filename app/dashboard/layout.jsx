// app/dashboard/layout.jsx
// Dashboard layout with navigation

import { auth } from '@/auth';
import { redirect } from 'next/navigation';
import { getDashboardNav } from '@/features/nav';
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

  const navItems = getDashboardNav();

  return (
    <div className={styles.dashboardLayout}>
      <PortalHeader navItems={navItems} />
      <main className={styles.main}>
        {children}
      </main>
    </div>
  );
}
