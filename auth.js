// auth.js
// NextAuth.js v5 configuration, shared by the route handler, server actions and pages.

import NextAuth from 'next-auth';
import Resend from 'next-auth/providers/resend';
import Credentials from 'next-auth/providers/credentials';
import { PrismaAdapter } from '@auth/prisma-adapter';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { sendVerificationEmail } from '@/lib/email';

// Email/password "test login" is for local development only.
// It is never registered in a production build.
const testLoginEnabled = process.env.NODE_ENV !== 'production';

const providers = [
  Resend({
    apiKey: process.env.AUTH_RESEND_KEY,
    from: 'noreply@avanti.cards',
    sendVerificationRequest: async ({ identifier, url }) => {
      // In development, log the link instead of emailing it
      if (process.env.NODE_ENV === 'development') {
        console.log(`📧 [DEV] Verification link: ${url}`);
        return;
      }
      await sendVerificationEmail({ identifier, url });
    },
  }),
];

if (testLoginEnabled) {
  providers.push(
    Credentials({
      name: 'Test login',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        const email = String(credentials?.email || '').trim().toLowerCase();
        const password = String(credentials?.password || '');
        if (!email || !password) return null;

        const user = await db.user.findUnique({ where: { email } });
        if (!user?.passwordHash || user.disabledAt) return null;

        const ok = await bcrypt.compare(password, user.passwordHash);
        return ok ? { id: user.id, email: user.email, name: user.name } : null;
      },
    })
  );
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(db),
  providers,
  pages: {
    signIn: '/auth/signin',
    verifyRequest: '/auth/verify',
    error: '/auth/error',
  },
  callbacks: {
    async signIn({ user }) {
      if (!user?.id) return true;
      const dbUser = await db.user.findUnique({
        where: { id: user.id },
        select: { disabledAt: true },
      });
      return !dbUser?.disabledAt;
    },
    async jwt({ token, user }) {
      // Sessions issued before an account was disabled must stop working.
      if (token.id && !user) {
        const dbUser = await db.user.findUnique({
          where: { id: token.id },
          select: { disabledAt: true },
        });
        if (!dbUser || dbUser.disabledAt) return { ...token, disabled: true };
      }
      if (user) {
        token.id = user.id;
        token.email = user.email;
        // The adapter does not always return emailVerified on the user object,
        // so read it from the database directly.
        try {
          const dbUser = await db.user.findUnique({
            where: { email: user.email || token.email },
            select: { emailVerified: true },
          });
          if (dbUser) token.emailVerified = dbUser.emailVerified;
        } catch (err) {
          console.error('Error fetching emailVerified from DB:', err.message);
        }
      }
      return token;
    },
    async session({ session, token }) {
      if (token.disabled) {
        return { expires: new Date(0).toISOString() };
      }
      if (session.user) {
        session.user.id = token.id;
        session.user.email = token.email;
        session.user.emailVerified = token.emailVerified;
      }
      return session;
    },
  },
  session: { strategy: 'jwt', maxAge: 30 * 24 * 60 * 60 },
  jwt: { maxAge: 30 * 24 * 60 * 60 },
});
