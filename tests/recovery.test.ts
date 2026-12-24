import { createHmac, randomBytes } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { consumeRecovery, issueRecovery, verifyRecovery } from "@/lib/dashboard/recovery";
import { adminDb } from "@/lib/db/admin";
import { RESET_MINUTES } from "@/lib/dashboard/reset";

vi.mock("@/lib/db/admin", () => ({ adminDb: vi.fn() }));

const identity = { userId: crypto.randomUUID(), sessionId: crypto.randomUUID() };
const key = randomBytes(32).toString("hex");
const insert = vi.fn();

beforeEach(() => {
  vi.stubEnv("RESET_SIGNING_KEY", key);
  vi.useFakeTimers();
  const used = new Set<string>();
  insert.mockImplementation(async ({ jti }: { jti: string }) => {
    if (used.has(jti)) return { error: { code: "23505" } };
    used.add(jti);
    return { error: null };
  });
  vi.mocked(adminDb).mockReturnValue({ from: () => ({ insert }) } as never);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

it("accepts only the bound user and session before expiry", async () => {
  const token = issueRecovery(identity);
  expect(verifyRecovery(token, identity)).toBeTruthy();
  expect(await consumeRecovery(token, { ...identity, userId: crypto.randomUUID() })).toBe(false);
  expect(await consumeRecovery(token, { ...identity, sessionId: crypto.randomUUID() })).toBe(false);
  expect(await consumeRecovery(token, { ...identity, sessionId: undefined })).toBe(false);
  vi.advanceTimersByTime(RESET_MINUTES * 60000);
  expect(await consumeRecovery(token, identity)).toBe(false);
  expect(insert).not.toHaveBeenCalled();
});

it("rejects legacy flags, modified signatures and signed grants for another purpose", async () => {
  const token = issueRecovery(identity);
  const [body, signature] = token.split(".");
  expect(await consumeRecovery("1", identity)).toBe(false);
  const forged = (signature[0] === "A" ? "B" : "A") + signature.slice(1);
  expect(await consumeRecovery(body + "." + forged, identity)).toBe(false);
  const claims = JSON.parse(Buffer.from(body, "base64url").toString());
  const other = Buffer.from(JSON.stringify({ ...claims, purpose: "login" })).toString("base64url");
  const signed = createHmac("sha256", key).update(other).digest("base64url");
  expect(await consumeRecovery(other + "." + signed, identity)).toBe(false);
  expect(insert).not.toHaveBeenCalled();
});

it("allows one concurrent redemption and rejects subsequent replay", async () => {
  const token = issueRecovery(identity);
  const redeem = () => consumeRecovery(token, identity);
  expect(await Promise.all([redeem(), redeem()])).toEqual([true, false]);
  expect(await redeem()).toBe(false);
  expect(await consumeRecovery(issueRecovery(identity), identity)).toBe(true);
});

it("fails closed without a database or a signing key", async () => {
  const token = issueRecovery(identity);
  insert.mockRejectedValueOnce(new Error("offline"));
  expect(await consumeRecovery(token, identity)).toBe(false);
  vi.mocked(adminDb).mockReturnValue(null);
  expect(await consumeRecovery(token, identity)).toBe(false);
  vi.stubEnv("RESET_SIGNING_KEY", "");
  expect(verifyRecovery(token, identity)).toBeNull();
  expect(() => issueRecovery(identity)).toThrow();
});
