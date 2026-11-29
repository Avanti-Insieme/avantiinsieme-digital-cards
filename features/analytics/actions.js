// features/analytics/actions.js
// Analytics data retrieval for dashboard

'use server';

import { auth } from '@/auth';
import { db } from '@/lib/db';
import { isFeatureEnabled } from '@/features/flags';

export async function getCardAnalytics(cardId) {
  if (!isFeatureEnabled('analytics')) {
    return { success: false, error: 'Analytics is turned off.' };
  }
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: 'Unauthorized' };
    }

    // Verify card ownership
    const card = await db.card.findUnique({
      where: { id: cardId },
    });

    if (!card || card.userId !== session.user.id) {
      return { success: false, error: 'Not found' };
    }

    // Get all events for this card
    const events = await db.cardEvent.findMany({
      where: { cardId },
      orderBy: { createdAt: 'desc' },
    });

    // Calculate metrics
    const totalViews = events.filter(e => e.eventType === 'card_view').length;
    const appleDownloads = events.filter(e => e.eventType === 'apple_wallet_download').length;
    const googleSaves = events.filter(e => e.eventType === 'google_wallet_save_requested').length;
    const socialShares = events.filter(e => e.eventType?.startsWith('social_share')).length;

    // Last 30 days
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentViews = events.filter(
      e => e.eventType === 'card_view' && new Date(e.createdAt) > thirtyDaysAgo
    ).length;

    // Events by type
    const eventsByType = {};
    events.forEach(event => {
      eventsByType[event.eventType] = (eventsByType[event.eventType] || 0) + 1;
    });

    return {
      success: true,
      analytics: {
        cardId,
        totalViews,
        recentViews,
        appleDownloads,
        googleSaves,
        socialShares,
        eventsByType,
        totalEvents: events.length,
        conversionRate: totalViews > 0 ? ((appleDownloads + googleSaves) / totalViews * 100).toFixed(2) : 0,
      },
    };
  } catch (error) {
    console.error('Get analytics error:', error);
    return { success: false, error: error.message };
  }
}

export async function getAllCardsAnalytics() {
  if (!isFeatureEnabled('analytics')) {
    return { success: false, error: 'Analytics is turned off.' };
  }
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: 'Unauthorized' };
    }

    // Get all user's cards
    const cards = await db.card.findMany({
      where: { userId: session.user.id },
      select: { id: true, firstName: true, lastName: true, slug: true, createdAt: true },
    });

    // Get analytics for each card
    const analyticsPromises = cards.map(async (card) => {
      const result = await getCardAnalytics(card.id);
      return {
        ...card,
        ...(result.success ? result.analytics : {}),
      };
    });

    const cardsAnalytics = await Promise.all(analyticsPromises);

    // Aggregate totals
    const totals = {
      cards: cardsAnalytics.length,
      totalViews: cardsAnalytics.reduce((sum, c) => sum + (c.totalViews || 0), 0),
      totalDownloads: cardsAnalytics.reduce((sum, c) => sum + (c.appleDownloads || 0) + (c.googleSaves || 0), 0),
      avgViewsPerCard: cardsAnalytics.length > 0 
        ? (cardsAnalytics.reduce((sum, c) => sum + (c.totalViews || 0), 0) / cardsAnalytics.length).toFixed(2)
        : 0,
    };

    return {
      success: true,
      cards: cardsAnalytics,
      totals,
    };
  } catch (error) {
    console.error('Get all analytics error:', error);
    return { success: false, error: error.message };
  }
}

export async function getCardTimeseries(cardId, days = 30) {
  if (!isFeatureEnabled('analytics')) {
    return { success: false, error: 'Analytics is turned off.' };
  }
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: 'Unauthorized' };
    }

    // Verify ownership
    const card = await db.card.findUnique({
      where: { id: cardId },
    });

    if (!card || card.userId !== session.user.id) {
      return { success: false, error: 'Not found' };
    }

    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const events = await db.cardEvent.findMany({
      where: {
        cardId,
        createdAt: { gte: startDate },
      },
      select: { eventType: true, createdAt: true },
    });

    // Group by date
    const byDate = {};
    events.forEach(event => {
      const date = new Date(event.createdAt).toISOString().split('T')[0];
      if (!byDate[date]) {
        byDate[date] = { date, views: 0, downloads: 0, shares: 0 };
      }
      
      if (event.eventType === 'card_view') byDate[date].views++;
      if (event.eventType === 'apple_wallet_download' || event.eventType === 'google_wallet_save_requested') {
        byDate[date].downloads++;
      }
      if (event.eventType?.startsWith('social_share')) byDate[date].shares++;
    });

    const timeseries = Object.values(byDate).sort((a, b) => new Date(a.date) - new Date(b.date));

    return {
      success: true,
      timeseries,
    };
  } catch (error) {
    console.error('Get timeseries error:', error);
    return { success: false, error: error.message };
  }
}
