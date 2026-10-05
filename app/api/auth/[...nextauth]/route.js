// app/api/auth/[...nextauth]/route.js
// NextAuth.js v5 configuration

import NextAuth from "next-auth";
import EmailProvider from "next-auth/providers/email";
import { PrismaAdapter } from "@next-auth/prisma-adapter";
// import { PrismaAdapter } from "@auth/prisma-adapter";
import { db } from "@/lib/db";
import { sendVerificationEmail } from "@/lib/email";

const authConfig = {
  adapter: PrismaAdapter(db),
  providers: [
    EmailProvider({
      server: {
        // Email configuration handled via sendVerificationEmail
      },
      sendVerificationRequest: async ({ url, email, provider, theme }) => {
        await sendVerificationEmail({ url, email });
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
};

export const { handlers: { GET, POST }, auth } = NextAuth(authConfig);
