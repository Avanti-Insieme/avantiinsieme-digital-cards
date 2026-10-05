// app/dashboard/settings/page.jsx
// Settings page

'use client';

import { useSession } from 'next-auth/react';
import styles from '@/styles/settings.module.css';

export default function SettingsPage() {
  const { data: session } = useSession();

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>Settings</h1>
        <p>Manage your account settings</p>
      </div>

      <section className={styles.section}>
        <h2>Account Information</h2>
        <div className={styles.field}>
          <label>Email</label>
          <p>{session?.user?.email}</p>
        </div>
        <div className={styles.field}>
          <label>Name</label>
          <p>{session?.user?.name || 'Not set'}</p>
        </div>
      </section>

      <section className={styles.section}>
        <h2>Preferences</h2>
        <div className={styles.field}>
          <label htmlFor="notifications">Email Notifications</label>
          <input
            type="checkbox"
            id="notifications"
            defaultChecked={true}
          />
        </div>
      </section>

      <section className={styles.section}>
        <h2>Danger Zone</h2>
        <button className={styles.btnDanger}>
          Delete Account
        </button>
        <p className={styles.warning}>
          This action cannot be undone. All your cards and data will be permanently deleted.
        </p>
      </section>
    </div>
  );
}
