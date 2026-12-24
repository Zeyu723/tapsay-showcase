import "server-only";
import { adminDb } from "./db/admin";
import type { EventType } from "./events";
import type { PlatformId } from "./platforms";

/**
 * Writes one event. Never throws: analytics must not break the customer flow.
 * Demo merchants from the config file (no database) are silently skipped.
 */
export async function recordEvent(e: {
  merchantId: string;
  tagId?: string;
  type: EventType;
  platform?: PlatformId;
  sessionId?: string;
  source: "server" | "browser";
}): Promise<void> {
  const db = adminDb();
  if (!db) return;
  const { error } = await db.from("events").insert({
    merchant_id: e.merchantId,
    tag_id: e.tagId ?? null,
    event_type: e.type,
    platform: e.platform ?? null,
    session_id: e.sessionId ?? null,
    source: e.source,
  });
  if (error) console.warn("[events] insert failed", { type: e.type, code: error.code });
}

/** Atomic monthly AI quota check (Postgres function). No database → no limit. */
export async function reserveAiGeneration(merchantId: string): Promise<boolean> {
  const db = adminDb();
  if (!db) return true;
  const { data, error } = await db.rpc("reserve_ai_generation", { p_merchant: merchantId });
  if (error) {
    console.warn("[quota] reserve failed, allowing", { code: error.code });
    return true;
  }
  return data === true;
}

/** True for the first use of a request id. No database → handled in process memory. */
export async function claimGenerationRequest(merchantId: string, requestId: string): Promise<boolean> {
  const db = adminDb();
  if (!db) return true;
  const { data, error } = await db.rpc("claim_generation_request", {
    p_merchant: merchantId,
    p_request: requestId,
  });
  if (error) {
    console.warn("[duplicate-guard] claim failed, allowing", { code: error.code });
    return true;
  }
  return data === true;
}
