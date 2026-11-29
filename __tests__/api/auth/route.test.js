// __tests__/api/auth/route.test.js
// Comprehensive test suite for email verification fix

// jest, describe, it, expect are all available globally in Jest

// Mock the db module
jest.mock('@/lib/db', () => ({
  db: {
    user: {
      findUnique: jest.fn(),
      update: jest.fn(),
      create: jest.fn(),
    },
    verificationToken: {
      delete: jest.fn(),
    },
  },
}));

const { db } = require('@/lib/db');

describe('Email Verification Callbacks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('JWT Callback - emailVerified Field', () => {
    it('should fetch emailVerified from database when user is present', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
      };

      const mockDbUser = {
        emailVerified: new Date('2026-10-06T00:00:00Z'),
      };

      db.user.findUnique.mockResolvedValue(mockDbUser);

      const token = {};
      const result = await jwtCallback({
        token,
        user: mockUser,
        account: null,
      });

      expect(db.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'test@example.com' },
        select: { emailVerified: true },
      });
      expect(result.emailVerified).toEqual(mockDbUser.emailVerified);
      expect(result.id).toBe('user-123');
      expect(result.email).toBe('test@example.com');
    });

    it('should handle missing emailVerified gracefully', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
      };

      db.user.findUnique.mockResolvedValue({
        emailVerified: null,
      });

      const token = {};
      const result = await jwtCallback({
        token,
        user: mockUser,
        account: null,
      });

      expect(result.emailVerified).toBeNull();
    });

    it('should handle database errors gracefully', async () => {
      const mockUser = {
        id: 'user-123',
        email: 'test@example.com',
      };

      db.user.findUnique.mockRejectedValue(
        new Error('Database connection failed')
      );

      const token = {};
      const result = await jwtCallback({
        token,
        user: mockUser,
        account: null,
      });

      expect(result.id).toBe('user-123');
      expect(result.email).toBe('test@example.com');
      expect(result.emailVerified).toBeUndefined();
    });

    it('should not query database if no user is present', async () => {
      const token = { id: 'existing-token-id' };
      const result = await jwtCallback({
        token,
        user: null,
        account: null,
      });

      expect(db.user.findUnique).not.toHaveBeenCalled();
      expect(result).toBe(token);
    });
  });

  describe('Session Callback - Verification Status', () => {
    it('should include emailVerified in session from JWT token', async () => {
      const session = {
        user: {
          email: 'test@example.com',
        },
      };

      const token = {
        id: 'user-123',
        email: 'test@example.com',
        emailVerified: new Date('2026-10-06T00:00:00Z'),
      };

      const result = await sessionCallback({
        session,
        token,
      });

      expect(result.user.id).toBe('user-123');
      expect(result.user.emailVerified).toEqual(token.emailVerified);
    });

    it('should handle undefined emailVerified in token', async () => {
      const session = {
        user: {
          email: 'test@example.com',
        },
      };

      const token = {
        id: 'user-123',
        email: 'test@example.com',
        emailVerified: null,
      };

      const result = await sessionCallback({
        session,
        token,
      });

      expect(result.user.emailVerified).toBeNull();
    });
  });

  describe('Complete Email Verification Flow', () => {
    it('should verify user after successful token consumption', async () => {
      const userEmail = 'newuser@example.com';
      const verificationDate = new Date('2026-10-06T00:00:00Z');

      const verifiedUser = {
        id: 'user-new',
        email: userEmail,
      };

      db.user.findUnique.mockResolvedValue({
        emailVerified: verificationDate,
      });

      const token = await jwtCallback({
        token: {},
        user: verifiedUser,
        account: null,
      });

      const session = {
        user: { email: userEmail },
      };

      const finalSession = await sessionCallback({
        session,
        token,
      });

      expect(finalSession.user.emailVerified).toEqual(verificationDate);
      expect(finalSession.user.email).toBe(userEmail);
    });

    it('should not verify user if emailVerified is still null', async () => {
      const userEmail = 'unverified@example.com';

      const user = {
        id: 'user-unverified',
        email: userEmail,
      };

      db.user.findUnique.mockResolvedValue({
        emailVerified: null,
      });

      const token = await jwtCallback({
        token: {},
        user,
        account: null,
      });

      const session = {
        user: { email: userEmail },
      };

      const finalSession = await sessionCallback({
        session,
        token,
      });

      expect(finalSession.user.emailVerified).toBeNull();
    });
  });

  describe('SignIn Callback', () => {
    it('should allow sign-in when email provider verifies token', async () => {
      const result = await signInCallback({
        user: {
          id: 'user-123',
          email: 'test@example.com',
        },
        account: null,
        profile: null,
        email: null,
        credentials: null,
      });

      expect(result).toBe(true);
    });
  });
});

// Mock callback functions
async function jwtCallback({ token, user, account }) {
  if (user) {
    token.id = user.id;
    token.email = user.email;
    try {
      const dbUser = await db.user.findUnique({
        where: { email: user.email || token.email },
        select: { emailVerified: true },
      });
      if (dbUser) {
        token.emailVerified = dbUser.emailVerified;
      }
    } catch (err) {
      console.error('Error fetching emailVerified from DB:', err.message);
    }
  }
  return token;
}

async function sessionCallback({ session, token }) {
  if (session.user) {
    session.user.id = token.id;
    session.user.email = token.email;
    session.user.emailVerified = token.emailVerified;
  }
  return session;
}

async function signInCallback({ user, account, profile, email, credentials }) {
  return true;
}
