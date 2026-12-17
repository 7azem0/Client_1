
import "dotenv/config";

import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";

import { prisma } from "../src/lib/prisma";

import {
  hashPassword,
  verifyPassword,
} from "../src/lib/auth/password";

import {
  createSession,
  getSessionUser,
  revokeSession,
} from "../src/lib/auth/session";

import {
  validateLogin,
  validateRegistration,
} from "../src/lib/auth/validation";

import {
  consumeRateLimit,
  resetRateLimit,
} from "../src/lib/auth/rate-limit";

async function main() {
  const testId = randomBytes(12).toString("hex");

  const email = `auth-test-${testId}@example.invalid`;

  const scope = "auth-integration-test";
  const identity = testId;

  const persistentScope = "auth-block-persistence-test";
  const persistentIdentity = testId;

  let userId: string | undefined;

  try {
    // --------------------------------------------------
    // 1. Password hashing
    // --------------------------------------------------

    console.log("1. Testing password hashing...");

    const password = "Test-Password-2026!";

    const passwordHash = await hashPassword(password);

    assert.notEqual(passwordHash, password);

    assert.equal(
      await verifyPassword(password, passwordHash),
      true,
    );

    assert.equal(
      await verifyPassword("Wrong-Password!", passwordHash),
      false,
    );

    console.log("   Password hashing passed.");

    // --------------------------------------------------
    // 2. Input validation
    // --------------------------------------------------

    console.log("2. Testing input validation...");

    const registration = validateRegistration({
      fullName: "Test Customer",
      email: "TEST@example.com",
      phone: "+201001234567",
      password,
      role: "ADMIN",
    });

    assert.equal(registration.success, true);

    if (registration.success) {
      assert.equal(registration.data.email, "test@example.com");

      assert.equal(registration.data.phone, "01001234567");

      // Customers must not be able to choose their own role.
      assert.equal("role" in registration.data, false);
    }

    const login = validateLogin({
      identifier: "TEST@example.com",
      password,
    });

    assert.equal(login.success, true);

    console.log("   Input validation passed.");

    // --------------------------------------------------
    // 3. Create isolated test customer
    // --------------------------------------------------

    console.log("3. Creating an isolated test customer...");

    const user = await prisma.user.create({
      data: {
        fullName: "Authentication Test Customer",
        email,
        passwordHash,
        role: "CUSTOMER",
      },
    });

    userId = user.id;

    console.log("   Test customer created.");

    // --------------------------------------------------
    // 4. Session creation and lookup
    // --------------------------------------------------

    console.log("4. Testing session creation and lookup...");

    const token = await createSession(user.id);

    const sessionUser = await getSessionUser(token);

    assert.ok(sessionUser);

    assert.equal(sessionUser.id, user.id);

    assert.equal(sessionUser.role, "CUSTOMER");

    console.log("   Session creation and lookup passed.");

    // --------------------------------------------------
    // 5. Session revocation
    // --------------------------------------------------

    console.log("5. Testing session revocation...");

    await revokeSession(token);

    const revokedUser = await getSessionUser(token);

    assert.equal(revokedUser, null);

    console.log("   Session revocation passed.");

    // --------------------------------------------------
    // 6. Inactive-account rejection
    // --------------------------------------------------

    console.log("6. Testing inactive-account rejection...");

    const inactiveToken = await createSession(user.id);

    await prisma.user.update({
      where: { id: user.id },
      data: { isActive: false },
    });

    const inactiveUser = await getSessionUser(inactiveToken);

    assert.equal(inactiveUser, null);

    console.log("   Inactive-account rejection passed.");

    // --------------------------------------------------
    // 7. Persistent rate limiting
    // --------------------------------------------------

    console.log("7. Testing persistent rate limiting...");

    const first = await consumeRateLimit(scope, identity, {
      limit: 2,
      windowMs: 60_000,
      blockDurationMs: 30_000,
    });

    const second = await consumeRateLimit(scope, identity, {
      limit: 2,
      windowMs: 60_000,
      blockDurationMs: 30_000,
    });

    const third = await consumeRateLimit(scope, identity, {
      limit: 2,
      windowMs: 60_000,
      blockDurationMs: 30_000,
    });

    assert.equal(first.allowed, true);

    assert.equal(second.allowed, true);

    assert.equal(third.allowed, false);

    assert.ok(third.retryAfterSeconds > 0);

    console.log("   Rate limiting passed.");

    // --------------------------------------------------
    // 8. Active block persistence
    // --------------------------------------------------

    console.log("8. Testing active block persistence...");

    // First attempt: allowed.
    const firstPersistent = await consumeRateLimit(
      persistentScope,
      persistentIdentity,
      {
        limit: 1,
        windowMs: 60_000,
        blockDurationMs: 30_000,
      },
    );

    assert.equal(firstPersistent.allowed, true);

    // Second attempt: exceeds the limit and creates a block.
    const blocked = await consumeRateLimit(
      persistentScope,
      persistentIdentity,
      {
        limit: 1,
        windowMs: 60_000,
        blockDurationMs: 30_000,
      },
    );

    assert.equal(blocked.allowed, false);

    assert.ok(blocked.retryAfterSeconds > 0);

    // Reproduce an expired attempt window while the block is active.
    const persistentKey = createHash("sha256")
      .update(`${persistentScope}:${persistentIdentity}`)
      .digest("hex");

    await prisma.rateLimitBucket.update({
      where: { key: persistentKey },
      data: {
        windowStartedAt: new Date(Date.now() - 120_000),
      },
    });

    // The active block must survive the expired window.
    const stillBlocked = await consumeRateLimit(
      persistentScope,
      persistentIdentity,
      {
        limit: 1,
        windowMs: 60_000,
        blockDurationMs: 30_000,
      },
    );

    assert.equal(stillBlocked.allowed, false);

    assert.ok(stillBlocked.retryAfterSeconds > 0);

    console.log("   Active block persistence passed.");

    console.log("\nAll authentication tests passed.");
  } finally {
    // Cleanup is isolated so a cleanup failure does not prevent
    // the remaining cleanup operations from running.

    try {
      await resetRateLimit(scope, identity);
    } finally {
      try {
        await resetRateLimit(
          persistentScope,
          persistentIdentity,
        );
      } finally {
        try {
          if (userId) {
            await prisma.user.deleteMany({
              where: { id: userId },
            });
          }
        } finally {
          await prisma.$disconnect();
        }
      }
    }
  }
}

main().catch((error) => {
  console.error("Authentication tests failed:", error);
  process.exitCode = 1;
});
