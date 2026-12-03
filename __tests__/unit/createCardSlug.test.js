// createCard gives each card its own address, so two people with the same name can both create cards.
jest.mock('@/auth', () => ({ auth: jest.fn() }));
jest.mock('@/lib/db', () => ({
  db: {
    subscription: { findUnique: jest.fn() },
    card: { count: jest.fn(), findUnique: jest.fn(), create: jest.fn() },
  },
}));

const { auth } = require('@/auth');
const { db } = require('@/lib/db');
const { createCard } = require('@/features/cards/actions');

const person = {
  firstName: 'John',
  lastName: 'Doe',
  jobTitle: 'Developer',
  company: 'Acme',
  email: 'john@example.com',
  themeIndex: 0,
  fontIndex: 0,
};

let taken;

beforeEach(() => {
  jest.clearAllMocks();
  taken = new Set();
  auth.mockResolvedValue({ user: { id: 'u1', email: 'john@example.com' } });
  db.subscription.findUnique.mockResolvedValue(null); // free plan: 1 card allowed
  db.card.count.mockResolvedValue(0);
  db.card.findUnique.mockImplementation(async ({ where }) => (taken.has(where.slug) ? { id: 'other' } : null));
  db.card.create.mockImplementation(async ({ data }) => ({ id: 'c-new', ...data }));
});

it('uses the plain name when the address is free', async () => {
  const res = await createCard(person);
  expect(res.success).toBe(true);
  expect(res.card.slug).toBe('john-doe');
});

it('adds a number when another John Doe already has the address', async () => {
  taken = new Set(['john-doe']);
  db.card.findUnique.mockImplementation(async ({ where }) => (taken.has(where.slug) ? { id: 'other' } : null));

  const res = await createCard(person);
  expect(res.success).toBe(true);
  expect(res.card.slug).toBe('john-doe-2');
});

it('skips every taken number', async () => {
  taken = new Set(['john-doe', 'john-doe-2', 'john-doe-3']);
  db.card.findUnique.mockImplementation(async ({ where }) => (taken.has(where.slug) ? { id: 'other' } : null));

  const res = await createCard(person);
  expect(res.card.slug).toBe('john-doe-4');
});

it('creates the slug from a name with accents and punctuation', async () => {
  const res = await createCard({ ...person, firstName: 'José', lastName: "Núñez-O'Neil" });
  expect(res.success).toBe(true);
  expect(res.card.slug).toBe('jose-nunez-o-neil');
});
