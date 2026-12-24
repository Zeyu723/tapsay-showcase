import "server-only";
import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { adminDb } from "../db/admin";
import { RESET_MINUTES } from "./reset";

const binding = z.object({ userId: z.uuid(), sessionId: z.uuid() });
type Binding = { userId: string; sessionId: string | undefined };
const grant = binding.extend({
  purpose: z.literal("password_reset"),
  exp: z.number().int(),
  jti: z.uuid(),
});
const lifetime = RESET_MINUTES * 60;
const now = () => Math.floor(Date.now() / 1000);

export function recoveryConfigured() {
  return (process.env.RESET_SIGNING_KEY?.trim().length ?? 0) >= 32 && !!adminDb();
}

function signature(payload: string) {
  const key = process.env.RESET_SIGNING_KEY?.trim();
  if (!key || key.length < 32) throw new Error("Missing password recovery signing key");
  return createHmac("sha256", key).update(payload).digest("base64url");
}

export function issueRecovery(identity: Binding) {
  const claims = { ...binding.parse(identity), purpose: "password_reset", exp: now() + lifetime, jti: randomUUID() };
  const payload = Buffer.from(JSON.stringify(claims)).toString("base64url");
  return payload + "." + signature(payload);
}

export function verifyRecovery(token: string | undefined, identity: Binding) {
  if (!token || token.length > 1024 || !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const [payload, mac] = token.split(".");
  try {
    if (!timingSafeEqual(Buffer.from(signature(payload)), Buffer.from(mac))) return null;
    const result = grant.safeParse(JSON.parse(Buffer.from(payload, "base64url").toString()));
    if (!result.success) return null;
    const { userId, sessionId, exp, jti } = result.data;
    const time = now();
    if (exp <= time || exp > time + lifetime || userId !== identity.userId || sessionId !== identity.sessionId) return null;
    return jti;
  } catch {
    return null;
  }
}

export async function consumeRecovery(token: string | undefined, identity: Binding) {
  const jti = verifyRecovery(token, identity);
  if (!jti) return false;
  try {
    const db = adminDb();
    if (!db) return false;
    // A unique insert must complete before Auth runs. Never fall back to process-local state.
    const { error } = await db.from("used_password_resets").insert({ jti });
    return !error;
  } catch {
    return false;
  }
}
