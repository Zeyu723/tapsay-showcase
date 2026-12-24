import { afterEach, expect, it, vi } from "vitest";
import { POST } from "@/app/api/events/route";
import { requestPasswordReset, signIn } from "@/app/dashboard/actions";
import { sessionDb } from "@/lib/db/session";
import { recordEvent } from "@/lib/record-event";
import { takeToken } from "@/lib/rate-limit";

vi.mock("next/headers", () => ({ headers: async () => new Headers() }));
vi.mock("@/lib/db/session", () => ({ sessionDb: vi.fn() }));
vi.mock("@/lib/record-event", () => ({ recordEvent: vi.fn() }));
vi.mock("@/lib/rate-limit", () => ({ takeToken: vi.fn(), hashForLimit: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

it("drops events and rejects account actions before touching counters or Auth without a trusted IP", async () => {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("TRUSTED_IP_HEADER", "x-real-ip");
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const response = await POST(new Request("http://localhost/api/events", {
    method: "POST",
    body: JSON.stringify({ tagToken: "demo-lantern-noodle", sessionId: crypto.randomUUID(), type: "landing_view" }),
  }));
  expect(response.status).toBe(204);
  const form = new FormData();
  form.set("email", "user@example.com");
  form.set("password", crypto.randomUUID());
  expect((await signIn({}, form)).error).toContain("服务暂不可用");
  expect((await requestPasswordReset({}, form)).error).toContain("服务暂不可用");
  expect(log).toHaveBeenCalledTimes(3);
  expect(takeToken).not.toHaveBeenCalled();
  expect(recordEvent).not.toHaveBeenCalled();
  expect(sessionDb).not.toHaveBeenCalled();
});
