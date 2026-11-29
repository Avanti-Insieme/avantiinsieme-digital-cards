// Tests the real analytics actions, including the selects that used to be broken.
jest.mock('@/auth', () => ({ auth: jest.fn() }));
jest.mock('@/lib/db', () => ({
  db: {
    card: { findUnique: jest.fn(), findMany: jest.fn() },
    cardEvent: { findMany: jest.fn() },
  },
}));

const { auth } = require('@/auth');
const { db } = require('@/lib/db');
const { getAllCardsAnalytics, getCardAnalytics, getCardTimeseries } = require('@/features/analytics/actions');

beforeEach(() => {
  jest.clearAllMocks();
  auth.mockResolvedValue({ user: { id: 'u1' } });
});

it('selects real card columns in getAllCardsAnalytics', async () => {
  db.card.findMany.mockResolvedValue([]);
  const result = await getAllCardsAnalytics();
  expect(db.card.findMany).toHaveBeenCalledWith({
    where: { userId: 'u1' },
    select: { id: true, firstName: true, lastName: true, slug: true, createdAt: true },
  });
  expect(result.success).toBe(true);
  expect(result.totals.cards).toBe(0);
});

it('counts card_view events in getCardAnalytics', async () => {
  db.card.findUnique.mockResolvedValue({ id: 'c1', userId: 'u1' });
  db.cardEvent.findMany.mockResolvedValue([
    { eventType: 'card_view', createdAt: new Date() },
    { eventType: 'card_view', createdAt: new Date() },
    { eventType: 'apple_wallet_download', createdAt: new Date() },
  ]);
  const result = await getCardAnalytics('c1');
  expect(result.analytics.totalViews).toBe(2);
  expect(result.analytics.appleDownloads).toBe(1);
});

it('selects eventType and createdAt in getCardTimeseries', async () => {
  db.card.findUnique.mockResolvedValue({ id: 'c1', userId: 'u1' });
  db.cardEvent.findMany.mockResolvedValue([]);
  await getCardTimeseries('c1', 7);
  expect(db.cardEvent.findMany).toHaveBeenCalledWith(
    expect.objectContaining({ select: { eventType: true, createdAt: true } })
  );
});
