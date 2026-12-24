import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../generated/prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

/**
 * Prisma client is created lazily on first use so that pages which have a
 * JSON fallback (see src/lib/catalog.ts) keep working when DATABASE_URL is
 * not set — e.g. `next build`/CI/Docker without a database, or a storefront
 * run in JSON-only mode. Any query without DATABASE_URL still fails loudly
 * with a clear error, at call time instead of import time.
 */
function createClient(): PrismaClient {
  const cached = globalForPrisma.prisma;
  if (cached) return cached;

  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL is not defined — set it in .env.local (see .env.example)."
    );
  }

  const client = new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });

  if (process.env.NODE_ENV !== "production") {
    globalForPrisma.prisma = client;
  }
  return client;
}

const prisma = new Proxy({} as PrismaClient, {
  get(_target, property) {
    const client = createClient();
    const value = (client as unknown as Record<PropertyKey, unknown>)[property];
    return typeof value === "function"
      ? (value as (...args: unknown[]) => unknown).bind(client)
      : value;
  },
});

export { prisma };
