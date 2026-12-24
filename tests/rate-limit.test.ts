import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as generate } from "@/app/api/generate/route";
import { register } from "@/instrumentation";
import { limitAddress } from "@/lib/client-ip";
import { hashForLimit, takeToken } from "@/lib/rate-limit";
import { rateLimitSalt } from "@/lib/rate-limit-salt";

const SALT_A = "a".repeat(32);
const SALT_B = "b".repeat(32);

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe("RATE_LIMIT_SALT", () => {
  it("fails fast in production when missing, even if a database key is present", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("RATE_LIMIT_SALT", "");
    vi.stubEnv("SUPABASE_SECRET_KEY", "x".repeat(40));
    expect(() => rateLimitSalt()).toThrow("RATE_LIMIT_SALT is required");
    expect(() => hashForLimit("203.0.113.7")).toThrow("RATE_LIMIT_SALT is required");
  });
  it("treats an unset NODE_ENV like production", () => {
    vi.stubEnv("NODE_ENV", undefined);
    vi.stubEnv("RATE_LIMIT_SALT", "");
    expect(() => rateLimitSalt()).toThrow("RATE_LIMIT_SALT is required");
  });
  it("rejects a short salt in every environment", () => {
    for (const env of ["production", "development", "test"]) {
      vi.stubEnv("NODE_ENV", env);
      vi.stubEnv("RATE_LIMIT_SALT", "too-short");
      expect(() => rateLimitSalt()).toThrow("at least 32 characters");
    }
  });
  it("uses a random per-process salt in development when missing", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("RATE_LIMIT_SALT", "");
    expect(rateLimitSalt()).toMatch(/^[0-9a-f]{64}$/);
    expect(rateLimitSalt()).toBe(rateLimitSalt());
  });
  it("is checked at startup, before any request is handled", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("RATE_LIMIT_SALT", "");
    await expect(register()).rejects.toThrow("RATE_LIMIT_SALT is required");
    vi.stubEnv("RATE_LIMIT_SALT", SALT_A);
    await expect(register()).rejects.toThrow("TRUSTED_IP_HEADER");
    vi.stubEnv("LOCAL_DEMO", "1");
    await expect(register()).resolves.toBeUndefined();
    expect(limitAddress(new Headers({ "x-forwarded-for": "203.0.113.1" }))).toBe("local-demo");
  });
});

describe("hashForLimit", () => {
  it("depends on the salt and only on the salt", () => {
    vi.stubEnv("RATE_LIMIT_SALT", SALT_A);
    const a = hashForLimit("203.0.113.7");
    vi.stubEnv("SUPABASE_SECRET_KEY", "changed");
    expect(hashForLimit("203.0.113.7")).toBe(a);
    vi.stubEnv("RATE_LIMIT_SALT", SALT_B);
    expect(hashForLimit("203.0.113.7")).not.toBe(a);
  });
  it("normalises case and spaces, and never contains the input", () => {
    expect(hashForLimit(" User@Example.com ")).toBe(hashForLimit("user@example.com"));
    expect(hashForLimit("203.0.113.7")).not.toContain("203.0.113.7");
  });
});

describe("POST /api/generate per-IP limit", () => {
  beforeEach(() => vi.stubEnv("TRUSTED_PROXY_HOPS", "1"));

  const post = (forwardedFor: string) =>
    generate(
      new Request("http://localhost/api/generate", {
        method: "POST",
        headers: { "x-forwarded-for": forwardedFor },
        body: JSON.stringify({
          tagToken: "demo-harbour-coffee",
          platform: "google",
          language: "en",
          dishIds: ["flat-white"],
          highlightIds: [],
          requestId: crypto.randomUUID(),
        }),
      }),
    );

  it("rejects missing production policy and missing trusted addresses separately", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("TRUSTED_PROXY_HOPS", "");
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await post("203.0.113.1")).status).toBe(503);
    vi.stubEnv("VERCEL", "1");
    expect((await post("203.0.113.1")).status).toBe(503);
    expect(log.mock.calls[0][0]).toContain("configuration");
    expect(log.mock.calls[1][0]).toContain("address");
  });

  it("cannot be escaped by forging X-Forwarded-For", async () => {
    for (let i = 0; i < 60; i++) expect((await post(`198.51.100.${i}, 203.0.113.7`)).status).toBe(200);
    expect((await post("198.51.100.250, 203.0.113.7")).status).toBe(429);
    // A different real client still has its own allowance.
    expect((await post("198.51.100.250, 203.0.113.8")).status).toBe(200);
  });
});

it("sweeps expired short windows without resetting a live long window", async () => {
  vi.useFakeTimers();
  await takeToken("long", 1, 3600);
  for (let i = 0; i < 5001; i++) await takeToken("short-" + i, 1, 60);
  vi.advanceTimersByTime(61000);
  await takeToken("sweep", 1, 60);
  expect(await takeToken("long", 1, 3600)).toBe(false);
  vi.advanceTimersByTime(3600000);
  expect(await takeToken("long", 1, 3600)).toBe(true);
});
