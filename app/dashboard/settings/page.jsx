// app/dashboard/settings/page.jsx
// Settings page

'use client';

import { useState } from 'react';
import { useSession, signOut } from 'next-auth/react';
import styles from '@/styles/settings.module.css';
import { disableAccount } from '@/features/account/actions';

export default function SettingsPage() {
  const { data: session } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleDisable() {
    const ok = window.confirm(
      'Disable your account? Your paid subscription will be cancelled immediately, you will be signed out, and you will not be able to sign in. Your cards and data are kept.'
    );
    if (!ok) return;

    setBusy(true);
    setError('');
    const result = await disableAccount();
    if (!result.success) {
      setBusy(false);
      setError(result.error || 'Could not disable your account.');
      return;
    }
    await signOut({ callbackUrl: '/' });
  }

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
        <button className={styles.btnDanger} onClick={handleDisable} disabled={busy}>
          {busy ? 'Disabling...' : 'Disable Account'}
        </button>
        <p className={styles.warning}>
          Your subscription is cancelled immediately and you will be signed out. Your cards and data are kept.
        </p>
        {error && <p className={styles.warning}>{error}</p>}
      </section>
    </div>
  );
}
