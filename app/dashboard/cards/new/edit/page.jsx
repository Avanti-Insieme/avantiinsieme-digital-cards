'use client';

import CardEditor from '@/components/editor/CardEditor';
import styles from '@/styles/editor.module.css';

export default function NewCardPage() {
  return (
    <div className={styles.container}>
      <h1>Create New Card</h1>
      <CardEditor cardId="new" />
    </div>
  );
}
