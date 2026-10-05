// app/api/auth/[...nextauth]/route.js
// NextAuth.js v5 configuration

import NextAuth from "next-auth";
import EmailProvider from "next-auth/providers/email";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { db } from "@/lib/db";
import { sendVerificationEmail } from "@/lib/email";

// Disable Edge Runtime for this route
export const runtime = 'nodejs';

const authConfig = {
  adapter: PrismaAdapter(db),
  providers: [
    EmailProvider({
      server: process.env.EMAIL_SERVER_HOST
        ? {
            host: process.env.EMAIL_SERVER_HOST,
            port: parseInt(process.env.EMAIL_SERVER_PORT || '587'),
            auth: {
              user: process.env.EMAIL_SERVER_USER,
              pass: process.env.EMAIL_SERVER_PASSWORD,
            },
          }
        : undefined,
      from: process.env.EMAIL_FROM || 'noreply@avanti.cards',
      // sendVerificationRequest: async ({ url, email, provider, theme }) => {
      sendVerificationRequest: async ({ identifier, provider, url }) => {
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
    async jwt({ token, user, account }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id;
        session.user.email = token.email;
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
      console.log('User signed in:', user.email);
    },
  },
  error: '/auth/error',
};

// export const { handlers: { GET, POST }, auth } = NextAuth(authConfig);
// export default NextAuth(authConfig);
// const { handler, auth } = NextAuth(authConfig);
export const { GET, POST, auth } = NextAuth(authConfig);
