'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createCard } from '@/app/actions/cards';
import CardEditor from '@/components/editor/CardEditor';
import styles from '@/styles/editor.module.css';

export default function NewCardPage() {
  const router = useRouter();
  const [card, setCard] = useState({
    name: '',
    title: '',
    company: '',
    email: '',
    phone: '',
    website: '',
    address: '',
    slug: '',
    bgColor: '336fcc',
    fgColor: 'ffffff',
    labelColor: 'e6e6e6',
  });

  const handleSave = async (updatedCard) => {
    const result = await createCard(updatedCard);
    if (result.success) {
      router.push('/dashboard/cards');
    }
    return result;
  };

  return (
    <div className={styles.container}>
      <h1>Create New Card</h1>
      <CardEditor card={card} onSave={handleSave} isNew={true} />
    </div>
  );
}
