// lib/db.js
// Prisma database connection

import { PrismaClient } from "@prisma/client";

const globalForPrisma = global;

export const db =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query"] : [],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
