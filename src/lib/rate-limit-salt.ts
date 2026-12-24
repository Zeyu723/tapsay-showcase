import { randomBytes } from "node:crypto";

export const MIN_SALT_LENGTH = 32;

/** Only used outside production, and different in every process. */
let ephemeralSalt: string | null = null;

/**
 * Key for the HMAC that hides IPs and emails in rate-limit counters.
 *
 * It has its own variable so that it can be rotated without touching database
 * credentials, and so that a database credential is never used as a hash key.
 * There is no hard-coded fallback: a known key would let anyone who can read the
 * counters recover the IPs by brute force (IPv4 has only 2^32 values).
 *
 * - Set:                 must be at least 32 characters, in every environment.
 * - Missing in dev/test: a random key per process. Counters reset on restart.
 *                        Set RATE_LIMIT_SALT to make them stable.
 * - Missing elsewhere:   throws. src/instrumentation.ts calls this at startup, so
 *                        a misconfigured server never serves a page.
 */
export function rateLimitSalt(): string {
  const salt = process.env.RATE_LIMIT_SALT?.trim();
  if (salt) {
    if (salt.length < MIN_SALT_LENGTH) {
      throw new Error(`RATE_LIMIT_SALT must be at least ${MIN_SALT_LENGTH} characters. Generate one with: openssl rand -hex 32`);
    }
    return salt;
  }
  if (process.env.NODE_ENV !== "development" && process.env.NODE_ENV !== "test") {
    throw new Error("RATE_LIMIT_SALT is required in production. Generate one with: openssl rand -hex 32");
  }
  return (ephemeralSalt ??= randomBytes(32).toString("hex"));
}
