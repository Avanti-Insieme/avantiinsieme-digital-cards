// app/dashboard/analytics/page.jsx
// Analytics dashboard

'use client';

import { useEffect, useState } from 'react';
import { getAllCardsAnalytics, getCardAnalytics } from '@/features/analytics/actions';
import styles from '@/styles/analytics.module.css';

export default function AnalyticsDashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedCard, setSelectedCard] = useState(null);

  useEffect(() => {
    async function loadAnalytics() {
      try {
        const result = await getAllCardsAnalytics();
        if (result.success) {
          setData(result);
          if (result.cards.length > 0) {
            setSelectedCard(result.cards[0]);
          }
        } else {
          setError(result.error);
        }
      } catch (err) {
        setError('Failed to load analytics');
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    loadAnalytics();
  }, []);

  if (loading) {
    return <div className={styles.container}><p>Loading analytics...</p></div>;
  }

  if (error) {
    return <div className={styles.container}><p className={styles.error}>{error}</p></div>;
  }

  return (
    <div className={styles.container}>
      <h1>Analytics Dashboard</h1>

      {/* Overview Cards */}
      <div className={styles.overview}>
        <div className={styles.metric}>
          <p className={styles.label}>Total Views</p>
          <p className={styles.value}>{data?.totals.totalViews || 0}</p>
        </div>
        <div className={styles.metric}>
          <p className={styles.label}>Total Downloads</p>
          <p className={styles.value}>{data?.totals.totalDownloads || 0}</p>
        </div>
        <div className={styles.metric}>
          <p className={styles.label}>Avg Views/Card</p>
          <p className={styles.value}>{data?.totals.avgViewsPerCard}</p>
        </div>
        <div className={styles.metric}>
          <p className={styles.label}>Active Cards</p>
          <p className={styles.value}>{data?.totals.cards}</p>
        </div>
      </div>

      {/* Card Selection */}
      <div className={styles.cardSelector}>
        <h2>Select Card</h2>
        <div className={styles.cardList}>
          {data?.cards.map(card => (
            <button
              key={card.id}
              className={`${styles.cardItem} ${selectedCard?.id === card.id ? styles.active : ''}`}
              onClick={() => setSelectedCard(card)}
            >
              <p className={styles.cardName}>{card.name}</p>
              <p className={styles.cardStats}>
                {card.totalViews || 0} views · {(card.appleDownloads || 0) + (card.googleSaves || 0)} downloads
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* Selected Card Analytics */}
      {selectedCard && (
        <div className={styles.cardAnalytics}>
          <h2>{selectedCard.name}</h2>
          
          <div className={styles.metrics}>
            <div className={styles.metricCard}>
              <p className={styles.label}>Total Views</p>
              <p className={styles.value}>{selectedCard.totalViews || 0}</p>
              <p className={styles.subtext}>Last 30 days: {selectedCard.recentViews || 0}</p>
            </div>

            <div className={styles.metricCard}>
              <p className={styles.label}>Apple Wallet</p>
              <p className={styles.value}>{selectedCard.appleDownloads || 0}</p>
              <p className={styles.subtext}>
                {selectedCard.totalViews > 0
                  ? ((selectedCard.appleDownloads || 0) / selectedCard.totalViews * 100).toFixed(1)
                  : 0}%
              </p>
            </div>

            <div className={styles.metricCard}>
              <p className={styles.label}>Google Wallet</p>
              <p className={styles.value}>{selectedCard.googleSaves || 0}</p>
              <p className={styles.subtext}>
                {selectedCard.totalViews > 0
                  ? ((selectedCard.googleSaves || 0) / selectedCard.totalViews * 100).toFixed(1)
                  : 0}%
              </p>
            </div>

            <div className={styles.metricCard}>
              <p className={styles.label}>Conversion Rate</p>
              <p className={styles.value}>{selectedCard.conversionRate}%</p>
              <p className={styles.subtext}>Downloads / Views</p>
            </div>
          </div>

          <div className={styles.details}>
            <h3>Event Breakdown</h3>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Event Type</th>
                  <th>Count</th>
                </tr>
              </thead>
              <tbody>
                {selectedCard.eventsByType && Object.entries(selectedCard.eventsByType).map(([type, count]) => (
                  <tr key={type}>
                    <td>{type}</td>
                    <td>{count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
