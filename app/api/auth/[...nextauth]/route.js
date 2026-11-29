// app/api/auth/[...nextauth]/route.js
// NextAuth.js v5 configuration

import NextAuth from "next-auth";
import Resend from "next-auth/providers/resend"
import { PrismaAdapter } from "@auth/prisma-adapter";
import { db } from "@/lib/db";
import { sendVerificationEmail } from "@/lib/email";

// Disable Edge Runtime for this route
export const runtime = 'nodejs';

const authConfig = {
  adapter: PrismaAdapter(db),
  providers: [
    Resend({
      apiKey: process.env.AUTH_RESEND_KEY,
      from: "noreply@avanti.cards",
      sendVerificationRequest: async ({ identifier, provider, url }) => {
        // In development, auto-verify instead of sending email
        if (process.env.NODE_ENV === 'development') {
          console.log(`📧 [DEV] Verification link: ${url}`);
          return;
        }
        await sendVerificationEmail({ identifier, url });
      },
    }),
  ],
  pages: {
    signIn: "/auth/signin",
    verifyRequest: "/auth/verify",
    error: "/auth/error",
  },
  callbacks: {
    async signIn({ user, account, profile, email, credentials }) {
      console.log('✅ Email verified and user signing in:', user.email);
      return true;
    },

    async jwt({ token, user, account }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        // CRITICAL FIX: Manually fetch emailVerified from database
        // The adapter may not populate it in the user object
        try {
          const dbUser = await db.user.findUnique({
            where: { email: user.email || token.email },
            select: { emailVerified: true },
          });
          if (dbUser) {
            token.emailVerified = dbUser.emailVerified;
            console.log(`📧 JWT: User ${user.email} emailVerified = ${!!dbUser.emailVerified}`);
          }
        } catch (err) {
          console.error('Error fetching emailVerified from DB:', err.message);
        }
      }
      return token;
    },

    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.email = token.email;
        session.user.emailVerified = token.emailVerified;
        console.log(`📧 Session: User ${session.user.email} emailVerified = ${!!token.emailVerified}`);
      }
      return session;
    },
  },
  session: {
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  jwt: {
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  debug: process.env.NODE_ENV === "development",
  events: {
    async signIn({ user }) {
      console.log('🔓 User signed in:', user.email);
    },
  },
  error: '/auth/error',
};

const { handlers } = NextAuth(authConfig);
export const { GET, POST } = handlers;
