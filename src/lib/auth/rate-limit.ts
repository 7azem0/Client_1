
import "server-only";

import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";

export type RateLimitOptions = {
  limit?: number;
  windowMs?: number;
  blockDurationMs?: number;
};

export type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  retryAfterSeconds: number;
};

const DEFAULT_LIMIT = 5;
const DEFAULT_WINDOW_MS = 15 * 60 * 1000;
const DEFAULT_BLOCK_MS = 15 * 60 * 1000;

function makeKey(scope: string, identity: string): string {
  return createHash("sha256")
    .update(`${scope}:${identity}`)
    .digest("hex");
}

export async function consumeRateLimit(
  scope: string,
  identity: string,
  options: RateLimitOptions = {},
): Promise<RateLimitResult> {
  const limit = options.limit ?? DEFAULT_LIMIT;
  const windowMs = options.windowMs ?? DEFAULT_WINDOW_MS;
  const blockDurationMs = options.blockDurationMs ?? DEFAULT_BLOCK_MS;

  if (
    !scope ||
    !identity ||
    !Number.isInteger(limit) ||
    limit < 1 ||
    !Number.isFinite(windowMs) ||
    windowMs < 1 ||
    !Number.isFinite(blockDurationMs) ||
    blockDurationMs < 1
  ) {
    throw new Error("Invalid rate limit configuration.");
  }

  const key = makeKey(scope, identity);

  const rows = await prisma.$queryRaw<
    Array<{
      attempts: number;
      windowStartedAt: Date;
      blockedUntil: Date | null;
    }>
  >`
    INSERT INTO "RateLimitBucket" (
      "key",
      "attempts",
      "windowStartedAt",
      "blockedUntil",
      "updatedAt"
    )
    VALUES (
      ${key},
      1,
      NOW(),
      NULL,
      NOW()
    )
    ON CONFLICT ("key")
    DO UPDATE SET
      "attempts" = CASE
        WHEN "RateLimitBucket"."blockedUntil" > NOW()
        THEN "RateLimitBucket"."attempts" + 1
        WHEN "RateLimitBucket"."windowStartedAt"
          <= NOW() - (${windowMs} * INTERVAL '1 millisecond')
        THEN 1
        ELSE "RateLimitBucket"."attempts" + 1
      END,
      "windowStartedAt" = CASE
        WHEN "RateLimitBucket"."blockedUntil" > NOW()
        THEN "RateLimitBucket"."windowStartedAt"
        WHEN "RateLimitBucket"."windowStartedAt"
          <= NOW() - (${windowMs} * INTERVAL '1 millisecond')
        THEN NOW()
        ELSE "RateLimitBucket"."windowStartedAt"
      END,
      "blockedUntil" = CASE
        WHEN "RateLimitBucket"."blockedUntil" > NOW()
        THEN "RateLimitBucket"."blockedUntil"
        WHEN "RateLimitBucket"."windowStartedAt"
          <= NOW() - (${windowMs} * INTERVAL '1 millisecond')
        THEN NULL
        WHEN "RateLimitBucket"."attempts" + 1 > ${limit}
        THEN NOW() + (${blockDurationMs} * INTERVAL '1 millisecond')
        ELSE NULL
      END,
      "updatedAt" = NOW()
    RETURNING
      "attempts",
      "windowStartedAt",
      "blockedUntil"
  `;

  const bucket = rows[0];

  if (!bucket) {
    throw new Error("Rate limit operation did not return a bucket.");
  }

  const now = Date.now();
  const blockedUntil = bucket.blockedUntil?.getTime() ?? 0;

  const allowed = bucket.attempts <= limit && blockedUntil <= now;

  const retryAfterSeconds = allowed
    ? 0
    : Math.max(1, Math.ceil((blockedUntil - now) / 1000));

  return {
    allowed,
    limit,
    remaining: Math.max(0, limit - bucket.attempts),
    retryAfterSeconds,
  };
}

export async function resetRateLimit(
  scope: string,
  identity: string,
): Promise<void> {
  if (!scope || !identity) {
    return;
  }

  await prisma.rateLimitBucket.deleteMany({
    where: {
      key: makeKey(scope, identity),
    },
  });
}
