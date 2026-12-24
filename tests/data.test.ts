import { describe, expect, it, vi } from "vitest";
import { generateDraft } from "@/lib/ai/generate";
import { browserEventSchema } from "@/lib/events";
import { merchants } from "@/lib/merchants/data";
import { merchantFromRow, optionsSchema, photosSchema, type MerchantRow } from "@/lib/merchants/schema";

const row: MerchantRow = {
  id: "11111111-1111-4111-8111-111111111111",
  slug: "test-shop",
  status: "active",
  is_demo: false,
  business_type: "retail",
  name_zh: "测试店",
  name_en: "Test Shop",
  cuisine_zh: "",
  cuisine_en: "",
  tagline_zh: "",
  tagline_en: "",
  address: "",
  accent: "#123456",
  google_cid: null,
  google_place_id: null,
  hashtags_zh: "",
  hashtags_en: "",
  dishes: [{ id: "a", label: { zh: "甲", en: "A" } }],
  highlights: "not an array",
  photos: [{ src: "javascript:alert(1)", alt: { zh: "x", en: "x" } }],
};

describe("merchantFromRow", () => {
  it("maps columns and degrades bad JSON to empty lists", () => {
    const m = merchantFromRow(row);
    expect(m.name).toEqual({ zh: "测试店", en: "Test Shop" });
    expect(m.businessType).toBe("retail");
    expect(merchantFromRow({ ...row, business_type: "unknown" }).businessType).toBe("food");
    expect(m.dishes).toHaveLength(1);
    expect(m.highlights).toEqual([]);
    expect(m.photos).toEqual([]); // non-https src rejected
    expect(m.google).toEqual({ cid: "", placeId: undefined });
  });
});

describe("content schemas", () => {
  it("rejects options with missing language or bad ids", () => {
    expect(optionsSchema.safeParse([{ id: "ok", label: { zh: "甲", en: "" } }]).success).toBe(false);
    expect(optionsSchema.safeParse([{ id: "Bad Id", label: { zh: "甲", en: "A" } }]).success).toBe(false);
  });
  it("accepts https and site-path photos only", () => {
    expect(photosSchema.safeParse([{ src: "/merchants/a/1.jpg", alt: { zh: "a", en: "a" } }]).success).toBe(true);
    expect(photosSchema.safeParse([{ src: "http://x/1.jpg", alt: { zh: "a", en: "a" } }]).success).toBe(false);
  });
});

describe("browserEventSchema", () => {
  const base = { type: "landing_view", sessionId: "abcdef12-3456" };
  it("needs exactly one of tag token or slug", () => {
    expect(browserEventSchema.safeParse({ ...base, tagToken: "demo-lantern-noodle" }).success).toBe(true);
    expect(browserEventSchema.safeParse({ ...base, slug: "lantern-noodle-house" }).success).toBe(true);
    expect(browserEventSchema.safeParse(base).success).toBe(false);
    expect(browserEventSchema.safeParse({ ...base, tagToken: "demo-lantern-noodle", slug: "x-y-z" }).success).toBe(false);
  });
  it("rejects server-only and unknown event types", () => {
    expect(browserEventSchema.safeParse({ ...base, type: "generation_ai", slug: "abc" }).success).toBe(false);
    expect(browserEventSchema.safeParse({ ...base, type: "purchase", slug: "abc" }).success).toBe(false);
  });
});

describe("AI quota", () => {
  it("falls back to a labelled template when the monthly quota is used up", async () => {
    vi.stubEnv("AI_API_KEY", "test-key");
    vi.stubEnv("AI_BASE_URL", "https://ai.example.com/v1");
    vi.stubEnv("AI_MODEL", "test-model");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const onResult = vi.fn(async () => {});
    const r = await generateDraft(
      {
        tagToken: "demo-lantern-noodle",
        platform: "google",
        language: "en",
        dishIds: ["beef-noodles"],
        highlightIds: [],
        note: "",
        requestId: "00000000-0000-4000-8000-00000000abcd",
      },
      { merchant: merchants[1], dishes: ["Beef noodle soup"], highlights: [], reserveAi: async () => false, onResult },
    );
    expect(r).toMatchObject({ source: "template", fallbackReason: "quota" });
    expect(fetchMock).not.toHaveBeenCalled();
    expect(onResult).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });
});
