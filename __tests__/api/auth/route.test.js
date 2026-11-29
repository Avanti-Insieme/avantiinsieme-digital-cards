// Tests the real auth configuration: sign-in guard, JWT/session callbacks, and test login.
jest.mock('next-auth', () => ({
  __esModule: true,
  default: jest.fn((config) => {
    global.__authConfig = config;
    return { handlers: {}, auth: jest.fn(), signIn: jest.fn(), signOut: jest.fn() };
  }),
}));
jest.mock('next-auth/providers/resend', () => ({
  __esModule: true,
  default: jest.fn(() => ({ id: 'resend' })),
}));
jest.mock('next-auth/providers/credentials', () => ({
  __esModule: true,
  default: jest.fn((options) => ({ id: 'credentials', ...options })),
}));
jest.mock('@auth/prisma-adapter', () => ({ PrismaAdapter: jest.fn(() => ({})) }));
jest.mock('@/lib/email', () => ({ sendVerificationEmail: jest.fn() }));
jest.mock('@/lib/db', () => ({
  db: { user: { findUnique: jest.fn() } },
}));

const bcrypt = require('bcryptjs');
const { db } = require('@/lib/db');
require('@/auth');
const config = global.__authConfig;

const credentialsProvider = () => config.providers.find((p) => p.id === 'credentials');

beforeEach(() => {
  jest.clearAllMocks();
});

describe('signIn callback', () => {
  it('allows an active user', async () => {
    db.user.findUnique.mockResolvedValue({ disabledAt: null });
    expect(await config.callbacks.signIn({ user: { id: 'u1' } })).toBe(true);
  });

  it('blocks a disabled user', async () => {
    db.user.findUnique.mockResolvedValue({ disabledAt: new Date() });
    expect(await config.callbacks.signIn({ user: { id: 'u1' } })).toBe(false);
  });
});

describe('jwt callback', () => {
  it('marks an existing token as disabled once the account is disabled', async () => {
    db.user.findUnique.mockResolvedValue({ disabledAt: new Date() });
    const token = await config.callbacks.jwt({ token: { id: 'u1' } });
    expect(token.disabled).toBe(true);
  });

  it('leaves an active user\'s token alone', async () => {
    db.user.findUnique.mockResolvedValue({ disabledAt: null });
    const token = await config.callbacks.jwt({ token: { id: 'u1' } });
    expect(token.disabled).toBeUndefined();
  });
});

describe('session callback', () => {
  it('returns an empty, expired session for a disabled token', async () => {
    const session = await config.callbacks.session({
      session: { user: { name: 'x' } },
      token: { id: 'u1', disabled: true },
    });
    expect(session.user).toBeUndefined();
    expect(new Date(session.expires).getTime()).toBe(0);
  });

  it('copies the user id onto the session for an active token', async () => {
    const session = await config.callbacks.session({
      session: { user: {} },
      token: { id: 'u1', email: 'a@b.c', emailVerified: null },
    });
    expect(session.user.id).toBe('u1');
  });
});

describe('test login (Credentials provider)', () => {
  it('is registered outside production', () => {
    expect(credentialsProvider()).toBeDefined();
  });

  it('accepts the correct password for an active user', async () => {
    const passwordHash = await bcrypt.hash('password', 4);
    db.user.findUnique.mockResolvedValue({
      id: 'u1', email: 'admin@test.com', name: 'Admin', passwordHash, disabledAt: null,
    });
    const user = await credentialsProvider().authorize({ email: 'admin@test.com', password: 'password' });
    expect(user).toEqual({ id: 'u1', email: 'admin@test.com', name: 'Admin' });
  });

  it('rejects a disabled user even with the right password', async () => {
    const passwordHash = await bcrypt.hash('password', 4);
    db.user.findUnique.mockResolvedValue({
      id: 'u1', email: 'admin@test.com', passwordHash, disabledAt: new Date(),
    });
    const user = await credentialsProvider().authorize({ email: 'admin@test.com', password: 'password' });
    expect(user).toBeNull();
  });
});
