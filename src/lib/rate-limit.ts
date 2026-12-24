import "server-only";
import { createHmac } from "node:crypto";
import { adminDb } from "./db/admin";
import { rateLimitSalt } from "./rate-limit-salt";

/** In-process fallback for demos without a database, and if the database call fails. */
const windows = new Map<string, { expiresAt: number; count: number }>();

function takeLocal(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const w = windows.get(key);
  if (!w || now >= w.expiresAt) {
    windows.set(key, { expiresAt: now + windowMs, count: 1 });
    if (windows.size > 5000) {
      for (const [k, v] of windows) if (now >= v.expiresAt) windows.delete(k);
    }
    return true;
  }
  if (w.count >= limit) return false;
  w.count += 1;
  return true;
}

/** Limit shared by every server instance, counted atomically in the database. */
export async function takeToken(key: string, limit: number, windowSeconds: number): Promise<boolean> {
  const db = adminDb();
  if (!db) return takeLocal(key, limit, windowSeconds * 1000);
  const { data, error } = await db.rpc("take_rate_limit", {
    p_key: key,
    p_limit: limit,
    p_window_seconds: windowSeconds,
  });
  if (error) {
    console.warn("[rate-limit] database check failed, using local limit", { code: error.code });
    return takeLocal(key, limit, windowSeconds * 1000);
  }
  return data === true;
}

/** Keyed hash, so IPs and emails are never stored in readable form. */
export function hashForLimit(value: string): string {
  return createHmac("sha256", rateLimitSalt()).update(value.trim().toLowerCase()).digest("base64url").slice(0, 32);
}
