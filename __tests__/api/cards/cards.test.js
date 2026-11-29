// Tests the real card actions against a mocked database and session.
jest.mock('@/lib/db', () => ({
  db: {
    card: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    cardEvent: { create: jest.fn() },
  },
}));
jest.mock('@/auth', () => ({ auth: jest.fn() }));

const { db } = require('@/lib/db');
const { auth } = require('@/auth');
const { listCards, deleteCard, getPublicCard } = require('@/features/cards/actions');

beforeEach(() => {
  jest.clearAllMocks();
  auth.mockResolvedValue({ user: { id: 'user-1' } });
});

describe('listCards', () => {
  it('rejects when there is no session', async () => {
    auth.mockResolvedValue(null);
    const result = await listCards();
    expect(result.success).toBe(false);
    expect(db.card.findMany).not.toHaveBeenCalled();
  });

  it('returns only the signed-in user\'s cards', async () => {
    db.card.findMany.mockResolvedValue([{ id: 'c1' }]);
    const result = await listCards();
    expect(db.card.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'user-1' } })
    );
    expect(result).toEqual({ success: true, cards: [{ id: 'c1' }] });
  });
});

describe('deleteCard', () => {
  it('refuses to delete a card the user does not own', async () => {
    db.card.findFirst.mockResolvedValue(null);
    const result = await deleteCard('c9');
    expect(result).toEqual({ success: false, error: 'Card not found' });
    expect(db.card.delete).not.toHaveBeenCalled();
  });
});

describe('getPublicCard', () => {
  it('does not show or log unpublished cards', async () => {
    db.card.findUnique.mockResolvedValue({ id: 'c1', userId: 'user-1', isPublished: false });
    const result = await getPublicCard('jane-doe');
    expect(result.success).toBe(false);
    expect(db.cardEvent.create).not.toHaveBeenCalled();
  });

  it('logs a card_view event for a published card', async () => {
    db.card.findUnique.mockResolvedValue({ id: 'c1', userId: 'user-1', isPublished: true });
    const result = await getPublicCard('jane-doe');
    expect(result.success).toBe(true);
    expect(db.cardEvent.create).toHaveBeenCalledWith({
      data: { cardId: 'c1', eventType: 'card_view', referrer: 'direct' },
    });
  });
});
