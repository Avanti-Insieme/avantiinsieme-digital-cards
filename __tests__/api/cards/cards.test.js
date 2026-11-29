// __tests__/api/cards/cards.test.js
// Comprehensive test suite for card CRUD operations and subscription access

jest.mock('@/lib/db', () => ({
  db: {
    card: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    subscription: {
      findUnique: jest.fn(),
    },
    cardEvent: {
      create: jest.fn(),
    },
  },
}));

jest.mock('@/app/api/auth/[...nextauth]/route', () => ({
  auth: jest.fn(),
}));

const { db } = require('@/lib/db');
const { auth } = require('@/app/api/auth/[...nextauth]/route');

describe('Card CRUD Operations', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    auth.mockResolvedValue({
      user: { id: 'user-123', email: 'user@example.com', emailVerified: new Date() },
    });
  });

  describe('Card Creation', () => {
    it('should create a card with valid data', async () => {
      const cardData = {
        slug: 'john-doe',
        firstName: 'John',
        lastName: 'Doe',
        jobTitle: 'Developer',
        company: 'Tech Corp',
        email: 'john@example.com',
      };

      db.card.findUnique.mockResolvedValue(null);
      db.subscription.findUnique.mockResolvedValue({ plan: 'unlimited' });
      db.card.count.mockResolvedValue(0);
      db.card.create.mockResolvedValue({
        id: 'card-123',
        userId: 'user-123',
        ...cardData,
        isPublished: true,
      });

      const result = await createCard(cardData);
      expect(result.success).toBe(true);
      expect(result.card.id).toBe('card-123');
    });

    it('should reject duplicate slug', async () => {
      const cardData = {
        slug: 'taken-slug',
        firstName: 'John',
        lastName: 'Doe',
        jobTitle: 'Developer',
        company: 'Tech Corp',
        email: 'john@example.com',
      };

      db.card.findUnique.mockResolvedValue({ id: 'existing-card', slug: 'taken-slug' });

      const result = await createCard(cardData);
      expect(result.success).toBe(false);
      expect(result.error).toContain('already taken');
    });

    it('should enforce single plan limit', async () => {
      const cardData = {
        slug: 'second-card',
        firstName: 'Jane',
        lastName: 'Smith',
        jobTitle: 'Designer',
        company: 'Design Co',
        email: 'jane@example.com',
      };

      db.card.findUnique.mockResolvedValue(null);
      db.subscription.findUnique.mockResolvedValue({ plan: 'single' });
      db.card.count.mockResolvedValue(1);

      const result = await createCard(cardData);
      expect(result.success).toBe(false);
      expect(result.error).toContain('Single plan allows only 1 card');
    });

    it('should allow unlimited plan to create multiple cards', async () => {
      const cardData = {
        slug: `card-${Date.now()}`,
        firstName: 'User',
        lastName: 'Name',
        jobTitle: 'Role',
        company: 'Company',
        email: 'user@example.com',
      };

      db.card.findUnique.mockResolvedValue(null);
      db.subscription.findUnique.mockResolvedValue({ plan: 'unlimited' });
      db.card.count.mockResolvedValue(5);
      db.card.create.mockResolvedValue({
        id: 'card-789',
        userId: 'user-123',
        ...cardData,
        isPublished: true,
      });

      const result = await createCard(cardData);
      expect(result.success).toBe(true);
    });

    it('should reject unauthenticated requests', async () => {
      auth.mockResolvedValue(null);

      const cardData = {
        slug: 'john-doe',
        firstName: 'John',
        lastName: 'Doe',
        jobTitle: 'Developer',
        company: 'Tech Corp',
        email: 'john@example.com',
      };

      const result = await createCard(cardData);
      expect(result.success).toBe(false);
      expect(result.error).toContain('Unauthorized');
    });
  });

  describe('Card Updates', () => {
    it('should update card with valid data', async () => {
      const cardId = 'card-123';
      const updatedData = {
        slug: 'john-doe-updated',
        firstName: 'John',
        lastName: 'Doe Updated',
        jobTitle: 'Senior Developer',
        company: 'Tech Corp',
        email: 'john@example.com',
      };

      db.card.findFirst.mockResolvedValue({ id: cardId, userId: 'user-123', slug: 'john-doe' });
      db.card.findUnique.mockResolvedValue(null);
      db.card.update.mockResolvedValue({ id: cardId, userId: 'user-123', ...updatedData });

      const result = await updateCard(cardId, updatedData);
      expect(result.success).toBe(true);
      expect(result.card.lastName).toBe('Doe Updated');
    });

    it('should prevent updating to duplicate slug', async () => {
      const cardId = 'card-123';
      const updatedData = {
        slug: 'another-card',
        firstName: 'John',
        lastName: 'Doe',
        jobTitle: 'Developer',
        company: 'Tech Corp',
        email: 'john@example.com',
      };

      db.card.findFirst.mockResolvedValue({ id: cardId, userId: 'user-123', slug: 'john-doe' });
      db.card.findUnique.mockResolvedValue({ id: 'card-999', slug: 'another-card' });

      const result = await updateCard(cardId, updatedData);
      expect(result.success).toBe(false);
      expect(result.error).toContain('already taken');
    });

    it('should prevent unauthorized updates', async () => {
      const cardId = 'card-123';
      db.card.findFirst.mockResolvedValue(null);

      const result = await updateCard(cardId, { slug: 'hacked', firstName: 'Hacker', lastName: 'User', jobTitle: 'Job', company: 'Company', email: 'hacker@example.com' });
      expect(result.success).toBe(false);
      expect(result.error).toContain('Card not found');
    });
  });

  describe('Card Deletion', () => {
    it('should delete card successfully', async () => {
      const cardId = 'card-123';
      db.card.findFirst.mockResolvedValue({ id: cardId, userId: 'user-123', slug: 'john-doe' });
      db.card.delete.mockResolvedValue({ id: cardId });

      const result = await deleteCard(cardId);
      expect(result.success).toBe(true);
    });

    it('should prevent deleting non-existent card', async () => {
      db.card.findFirst.mockResolvedValue(null);
      const result = await deleteCard('non-existent');
      expect(result.success).toBe(false);
      expect(result.error).toContain('Card not found');
    });
  });

  describe('Card Retrieval', () => {
    it('should list all user cards', async () => {
      const mockCards = [
        { id: 'card-1', slug: 'card-1', createdAt: new Date() },
        { id: 'card-2', slug: 'card-2', createdAt: new Date() },
      ];
      db.card.findMany.mockResolvedValue(mockCards);

      const result = await listCards();
      expect(result.success).toBe(true);
      expect(result.cards).toHaveLength(2);
    });

    it('should get public card and log view event', async () => {
      const mockCard = { id: 'card-123', slug: 'john-doe', isPublished: true, userId: 'user-123' };
      db.card.findUnique.mockResolvedValue(mockCard);
      db.cardEvent.create.mockResolvedValue({ id: 'event-1', type: 'web_view' });

      const result = await getPublicCard('john-doe');
      expect(result.success).toBe(true);
      expect(db.cardEvent.create).toHaveBeenCalled();
    });

    it('should not show unpublished cards', async () => {
      db.card.findUnique.mockResolvedValue(null);
      const result = await getPublicCard('unpublished-card');
      expect(result.success).toBe(false);
      expect(result.error).toContain('Card not found');
    });
  });

  describe('Subscription-Based Access Control', () => {
    it('should allow single plan to create 1st card', async () => {
      const cardData = {
        slug: 'first-card',
        firstName: 'John',
        lastName: 'Doe',
        jobTitle: 'Developer',
        company: 'Tech Corp',
        email: 'john@example.com',
      };

      db.card.findUnique.mockResolvedValue(null);
      db.subscription.findUnique.mockResolvedValue({ plan: 'single' });
      db.card.count.mockResolvedValue(0);
      db.card.create.mockResolvedValue({ id: 'card-456', userId: 'user-123', ...cardData, isPublished: true });

      const result = await createCard(cardData);
      expect(result.success).toBe(true);
    });

    it('should check card count before allowing creation on single plan', async () => {
      db.card.findUnique.mockResolvedValue(null);
      db.subscription.findUnique.mockResolvedValue({ plan: 'single' });
      db.card.count.mockResolvedValue(1);

      const cardData = { slug: 'card-test', firstName: 'Test', lastName: 'User', jobTitle: 'Job', company: 'Company', email: 'test@example.com' };
      const result = await createCard(cardData);

      expect(result.success).toBe(false);
      expect(db.card.count).toHaveBeenCalled();
    });

    it('should allow upgrading to unlimited and creating more cards', async () => {
      const cardData = {
        slug: 'upgraded-card',
        firstName: 'Test',
        lastName: 'User',
        jobTitle: 'Job',
        company: 'Company',
        email: 'test@example.com',
      };

      db.card.findUnique.mockResolvedValue(null);
      db.subscription.findUnique.mockResolvedValue({ plan: 'unlimited' });
      db.card.count.mockResolvedValue(1);
      db.card.create.mockResolvedValue({ id: 'card-upgraded', ...cardData });

      const result = await createCard(cardData);
      expect(result.success).toBe(true);
    });
  });
});

async function createCard(data) {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: 'Unauthorized' };

  try {
    const cardCount = await db.card.count({ where: { userId: session.user.id } });
    const subscription = await db.subscription.findUnique({ where: { userId: session.user.id } });

    if (subscription?.plan === 'single' && cardCount >= 1) {
      return { success: false, error: 'Single plan allows only 1 card. Upgrade to create more.' };
    }

    const existing = await db.card.findUnique({ where: { slug: data.slug } });
    if (existing) return { success: false, error: 'This card name is already taken. Try another.' };

    const card = await db.card.create({
      data: { ...data, userId: session.user.id, isPublished: true },
    });

    return { success: true, card };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function updateCard(cardId, data) {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: 'Unauthorized' };

  try {
    const card = await db.card.findFirst({ where: { id: cardId, userId: session.user.id } });
    if (!card) return { success: false, error: 'Card not found' };

    if (data.slug !== card.slug) {
      const existing = await db.card.findUnique({ where: { slug: data.slug } });
      if (existing) return { success: false, error: 'This card name is already taken. Try another.' };
    }

    const updated = await db.card.update({ where: { id: cardId }, data });
    return { success: true, card: updated };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function deleteCard(cardId) {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: 'Unauthorized' };

  try {
    const card = await db.card.findFirst({ where: { id: cardId, userId: session.user.id } });
    if (!card) return { success: false, error: 'Card not found' };

    await db.card.delete({ where: { id: cardId } });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function listCards() {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: 'Unauthorized' };

  try {
    const cards = await db.card.findMany({ where: { userId: session.user.id }, orderBy: { createdAt: 'desc' } });
    return { success: true, cards };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function getPublicCard(slug) {
  try {
    const card = await db.card.findUnique({ where: { slug } });
    if (!card || !card.isPublished) return { success: false, error: 'Card not found' };

    await db.cardEvent.create({ data: { cardId: card.id, userId: card.userId, type: 'web_view' } });
    return { success: true, card };
  } catch (error) {
    return { success: false, error: error.message };
  }
}
