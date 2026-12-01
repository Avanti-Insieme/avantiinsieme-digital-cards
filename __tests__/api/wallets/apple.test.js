// Tests the real Apple Wallet route handler: public for published cards only.
jest.mock('@/lib/db', () => ({
  db: {
    card: { findUnique: jest.fn() },
    cardEvent: { create: jest.fn() },
  },
}));
jest.mock('@/features/wallets/apple/pass', () => ({
  generateAppleWalletPass: jest.fn(async () => ({
    success: true,
    files: { 'pass.json': Buffer.from('{}'), 'manifest.json': Buffer.from('{}'), signature: Buffer.from('x') },
    filename: 'jane-doe-pass.pkpass',
  })),
}));
jest.mock('@/auth', () => ({ auth: jest.fn() }));

const { db } = require('@/lib/db');
const { auth } = require('@/auth');
const { handleAppleWalletGet } = require('@/features/wallets/apple/handler');

const request = new Request('http://localhost/api/cards/c1/apple-wallet', {
  headers: { 'user-agent': 'test' },
});
const context = { params: Promise.resolve({ id: 'c1' }) };

beforeEach(() => {
  jest.clearAllMocks();
  auth.mockResolvedValue(null);
});

it('returns 404 for an unpublished card', async () => {
  db.card.findUnique.mockResolvedValue({ id: 'c1', isPublished: false });
  const response = await handleAppleWalletGet(request, context);
  expect(response.status).toBe(404);
});

it('returns a pkpass for a published card without sign-in or a subscription', async () => {
  db.card.findUnique.mockResolvedValue({ id: 'c1', slug: 'jane-doe', name: 'Jane', email: 'j@x.io', isPublished: true });
  const response = await handleAppleWalletGet(request, context);
  expect(response.status).toBe(200);
  expect(response.headers.get('content-type')).toBe('application/vnd.apple.pkpass');
  expect(response.headers.get('content-disposition')).toContain('jane-doe-pass.pkpass');
  expect(db.cardEvent.create).toHaveBeenCalledWith({
    data: expect.objectContaining({ cardId: 'c1', eventType: 'apple_wallet_download' }),
  });
});
