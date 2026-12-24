import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DuplicateRequestError, generateDraft } from "@/lib/ai/generate";
import { merchants } from "@/lib/merchants/data";

const merchant = merchants[1];
const baseReq = {
  tagToken: "demo-lantern-noodle",
  platform: "xiaohongshu" as const,
  language: "zh" as const,
  dishIds: ["beef-noodles"],
  highlightIds: [],
  note: "",
};
const ctx = { merchant, dishes: ["牛肉面"], highlights: [] };
let n = 0;
const rid = () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;

beforeEach(() => {
  vi.stubEnv("AI_BASE_URL", "https://ai.example.com/v1/");
  vi.stubEnv("AI_MODEL", "test-model");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe("generateDraft", () => {
  it("keeps prior drafts out of later requests and owner hashtags out of instructions", async () => {
    vi.stubEnv("AI_API_KEY", "test-key");
    const calls: { content: string }[][] = [];
    vi.stubGlobal("fetch", async (_url: string, init: RequestInit) => {
      calls.push(JSON.parse(String(init.body)).messages);
      const content = calls.length === 1 ? "牛肉面 prior-private-line" : "牛肉面";
      return Response.json({ choices: [{ message: { content } }] });
    });
    const shop = { ...ctx, merchant: { ...merchant, hashtags: { zh: "owner-input", en: "" } } };
    await generateDraft({ ...baseReq, note: "private-note", requestId: rid() }, shop);
    await generateDraft({ ...baseReq, requestId: rid() }, shop);
    expect(calls).toHaveLength(2);
    expect(JSON.stringify(calls[1])).not.toMatch(/prior-private-line|private-note/);
    expect(calls[1][0].content).not.toContain("owner-input");
    expect(calls[1][1].content).toContain("owner-input");
  });

  it("uses a labelled template when no key is configured", async () => {
    vi.stubEnv("AI_API_KEY", "");
    const r = await generateDraft({ ...baseReq, requestId: rid() }, ctx);
    expect(r.source).toBe("template");
    expect(r.fallbackReason).toBe("not_configured");
  });

  it("calls the configured provider and returns an AI draft", async () => {
    vi.stubEnv("AI_API_KEY", "test-key");
    const fetchMock = vi.fn(async () =>
      Response.json({
        model: "test-model",
        choices: [{ message: { content: '"牛肉面真的香\n\n#LanternNoodleHouse"' } }],
        usage: { prompt_tokens: 10, completion_tokens: 5 },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const r = await generateDraft({ ...baseReq, requestId: rid() }, ctx);
    expect(r).toMatchObject({ source: "ai", draft: "牛肉面真的香\n\n#LanternNoodleHouse" });

    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://ai.example.com/v1/chat/completions");
    const body = JSON.parse(String(init.body));
    expect(body.model).toBe("test-model");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer test-key");
  });

  it("falls back to a labelled template when the AI call fails", async () => {
    vi.stubEnv("AI_API_KEY", "test-key");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("nope", { status: 401 })));
    const r = await generateDraft({ ...baseReq, requestId: rid() }, ctx);
    expect(r.source).toBe("template");
    expect(r.fallbackReason).toBe("ai_error");
  });

  it("rewrites once when the draft invents who the customer came with", async () => {
    vi.stubEnv("AI_API_KEY", "test-key");
    const replies = ["和朋友来的，牛肉面很香", "牛肉面很香，辣得过瘾"];
    const fetchMock = vi.fn(async () => Response.json({ choices: [{ message: { content: replies.shift() } }] }));
    vi.stubGlobal("fetch", fetchMock);
    const r = await generateDraft({ ...baseReq, requestId: rid() }, ctx);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(r.draft).toBe("牛肉面很香，辣得过瘾");
  });

  it("rewrites once when the draft skips a selected dish", async () => {
    vi.stubEnv("AI_API_KEY", "test-key");
    const replies = ["牛肉面很香", "牛肉面很香，馄饨也不错"];
    const fetchMock = vi.fn(async () => Response.json({ choices: [{ message: { content: replies.shift() } }] }));
    vi.stubGlobal("fetch", fetchMock);
    const r = await generateDraft(
      { ...baseReq, dishIds: ["beef-noodles", "wontons"], requestId: rid() },
      { ...ctx, dishes: ["牛肉面", "红油馄饨"] },
    );
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(r.draft).toBe("牛肉面很香，馄饨也不错");
  });

  it("rejects a requestId another server instance already claimed, without using quota", async () => {
    vi.stubEnv("AI_API_KEY", "test-key");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const reserveAi = vi.fn(async () => true);
    await expect(
      generateDraft({ ...baseReq, requestId: rid() }, { ...ctx, claimRequest: async () => false, reserveAi }),
    ).rejects.toBeInstanceOf(DuplicateRequestError);
    expect(reserveAi).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("returns the same result for a repeated requestId without calling AI twice", async () => {
    vi.stubEnv("AI_API_KEY", "test-key");
    const fetchMock = vi.fn(async () => Response.json({ choices: [{ message: { content: "牛肉面，一次" } }] }));
    vi.stubGlobal("fetch", fetchMock);
    const req = { ...baseReq, requestId: rid() };
    const [a, b] = await Promise.all([generateDraft(req, ctx), generateDraft(req, ctx)]);
    expect(a).toEqual(b);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
