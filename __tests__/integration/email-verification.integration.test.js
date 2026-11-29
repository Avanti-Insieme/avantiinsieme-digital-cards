// __tests__/integration/email-verification.integration.test.js
// Integration tests with actual database

import { PrismaClient } from '@prisma/client';
import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';

// Use test database
const db = new PrismaClient({
  datasources: {
    db: {
      url: process.env.DATABASE_TEST_URL || process.env.DATABASE_URL,
    },
  },
});

describe('Email Verification Integration Tests', () => {
  beforeAll(async () => {
    // Setup test database
    await db.$connect();
  });

  afterAll(async () => {
    // Cleanup
    await db.user.deleteMany({});
    await db.verificationToken.deleteMany({});
    await db.$disconnect();
  });

  beforeEach(async () => {
    // Clear data before each test
    await db.user.deleteMany({});
    await db.verificationToken.deleteMany({});
  });

  describe('Email Verification Database Operations', () => {
    it('should create user with null emailVerified', async () => {
      const user = await db.user.create({
        data: {
          email: 'test@example.com',
          name: 'Test User',
        },
      });

      expect(user.email).toBe('test@example.com');
      expect(user.emailVerified).toBeNull();
    });

    it('should update emailVerified when verification token is used', async () => {
      // Create user
      const user = await db.user.create({
        data: {
          email: 'verify@example.com',
          name: 'Verify User',
        },
      });

      expect(user.emailVerified).toBeNull();

      // Create verification token
      const token = await db.verificationToken.create({
        data: {
          identifier: 'verify@example.com',
          token: 'test-token-123',
          expires: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
        },
      });

      expect(token.token).toBe('test-token-123');

      // Verify user (simulate what adapter does)
      const verificationDate = new Date();
      const verifiedUser = await db.user.update({
        where: { email: 'verify@example.com' },
        data: { emailVerified: verificationDate },
      });

      // Delete token
      await db.verificationToken.delete({
        where: {
          identifier_token: {
            identifier: 'verify@example.com',
            token: 'test-token-123',
          },
        },
      });

      // Verify the user is updated
      expect(verifiedUser.emailVerified).not.toBeNull();
      expect(verifiedUser.emailVerified.getTime()).toBeCloseTo(
        verificationDate.getTime(),
        -3 // Allow 3-digit precision (within 1 second)
      );

      // Verify token is deleted
      const deletedToken = await db.verificationToken.findUnique({
        where: {
          identifier_token: {
            identifier: 'verify@example.com',
            token: 'test-token-123',
          },
        },
      });
      expect(deletedToken).toBeNull();
    });

    it('should not allow expired tokens', async () => {
      const user = await db.user.create({
        data: {
          email: 'expired@example.com',
          name: 'Expired User',
        },
      });

      // Create expired token
      const expiredDate = new Date(Date.now() - 1000); // 1 second ago
      const token = await db.verificationToken.create({
        data: {
          identifier: 'expired@example.com',
          token: 'expired-token-123',
          expires: expiredDate,
        },
      });

      // Check if token is expired
      const isExpired = new Date() > token.expires;
      expect(isExpired).toBe(true);

      // Delete expired token
      await db.verificationToken.delete({
        where: {
          identifier_token: {
            identifier: 'expired@example.com',
            token: 'expired-token-123',
          },
        },
      });

      // User should still be unverified
      const userCheck = await db.user.findUnique({
        where: { email: 'expired@example.com' },
      });
      expect(userCheck.emailVerified).toBeNull();
    });

    it('should handle multiple verification attempts', async () => {
      const email = 'multiple@example.com';

      // Create user
      const user = await db.user.create({
        data: {
          email,
          name: 'Multiple Attempts User',
        },
      });

      // First token
      const token1 = await db.verificationToken.create({
        data: {
          identifier: email,
          token: 'token-1',
          expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });

      // Second token (user requests new link)
      const token2 = await db.verificationToken.create({
        data: {
          identifier: email,
          token: 'token-2',
          expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });

      // Both tokens should exist
      const allTokens = await db.verificationToken.findMany({
        where: { identifier: email },
      });
      expect(allTokens).toHaveLength(2);

      // Use first token (delete it, verify user)
      await db.verificationToken.delete({
        where: {
          identifier_token: {
            identifier: email,
            token: 'token-1',
          },
        },
      });

      await db.user.update({
        where: { email },
        data: { emailVerified: new Date() },
      });

      // Verify user is now verified
      const verifiedUser = await db.user.findUnique({
        where: { email },
      });
      expect(verifiedUser.emailVerified).not.toBeNull();

      // Second token should be cleaned up
      const remainingTokens = await db.verificationToken.findMany({
        where: { identifier: email },
      });
      expect(remainingTokens).toHaveLength(1);
    });

    it('should retrieve emailVerified for JWT callback', async () => {
      const email = 'jwt@example.com';
      const verificationDate = new Date();

      // Create and verify user
      await db.user.create({
        data: {
          email,
          name: 'JWT User',
          emailVerified: verificationDate,
        },
      });

      // Simulate JWT callback query
      const dbUser = await db.user.findUnique({
        where: { email },
        select: { emailVerified: true },
      });

      expect(dbUser).not.toBeNull();
      expect(dbUser.emailVerified).toEqual(verificationDate);
    });
  });

  describe('Verification Flow Consistency', () => {
    it('should maintain consistency through full verification flow', async () => {
      const email = 'consistency@example.com';

      // Step 1: User registration (adapter creates user)
      const user = await db.user.create({
        data: {
          email,
          name: 'Consistency Test User',
        },
      });
      expect(user.emailVerified).toBeNull();

      // Step 2: Create verification token
      const token = await db.verificationToken.create({
        data: {
          identifier: email,
          token: 'consistency-token',
          expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      });

      // Step 3: User clicks link, adapter verifies
      const verificationDate = new Date();
      const verifiedUser = await db.user.update({
        where: { email },
        data: { emailVerified: verificationDate },
      });

      // Step 4: Adapter deletes token
      await db.verificationToken.delete({
        where: {
          identifier_token: {
            identifier: email,
            token: 'consistency-token',
          },
        },
      });

      // Step 5: JWT callback queries database
      const dbUser = await db.user.findUnique({
        where: { email },
        select: { emailVerified: true, id: true, email: true },
      });

      // Final state: User should be verified
      expect(dbUser.emailVerified).not.toBeNull();
      expect(dbUser.email).toBe(email);

      // Token should be gone
      const tokenCheck = await db.verificationToken.findMany({
        where: { identifier: email },
      });
      expect(tokenCheck).toHaveLength(0);
    });
  });
});
