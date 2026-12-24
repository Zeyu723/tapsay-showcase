import { cacheLife, cacheTag } from "next/cache";
import { adminDb } from "../db/admin";
import { merchants as demoMerchants, tags as demoTags } from "./data";
import { MERCHANT_COLUMNS, merchantFromRow, tagFromRow, type MerchantRow, type TagRow } from "./schema";
import type { Merchant, Tag } from "./types";

export type * from "./types";

export type TagResolution =
  | { ok: true; tag: Tag; merchant: Merchant }
  | { ok: false; reason: "not_found" | "paused" };

/** Cache tags, so dashboard saves can refresh public pages immediately. */
export const merchantCacheTag = (merchantId: string) => `merchant:${merchantId}`;
export const tokenCacheTag = (token: string) => `tag:${token}`;

// ------------------------------------------------------------ demo (config file)

function judge(tag: Tag | undefined, merchant: Merchant | undefined): TagResolution {
  if (!tag || !merchant) return { ok: false, reason: "not_found" };
  if (tag.status !== "active" || merchant.status !== "active") return { ok: false, reason: "paused" };
  return { ok: true, tag, merchant };
}

export function resolveDemoTag(token: string): TagResolution {
  const tag = demoTags.find((t) => t.token === token);
  return judge(tag, demoMerchants.find((m) => m.id === tag?.merchantId));
}

// ------------------------------------------------------------ database

async function resolveTagFromDb(token: string): Promise<TagResolution> {
  "use cache";
  cacheLife("minutes");
  cacheTag(tokenCacheTag(token));
  return queryTag(token, (merchantId) => cacheTag(merchantCacheTag(merchantId)));
}

async function queryTag(token: string, onMerchant?: (merchantId: string) => void): Promise<TagResolution> {
  const db = adminDb()!;
  const { data: tagRow } = await db
    .from("tags")
    .select("id, merchant_id, token, label, status")
    .eq("token", token)
    .maybeSingle<TagRow>();
  if (!tagRow) return { ok: false, reason: "not_found" };
  onMerchant?.(tagRow.merchant_id);
  const { data: row } = await db
    .from("merchants")
    .select(MERCHANT_COLUMNS)
    .eq("id", tagRow.merchant_id)
    .maybeSingle<MerchantRow>();
  return judge(tagFromRow(tagRow), row ? merchantFromRow(row) : undefined);
}

async function merchantBySlugFromDb(slug: string): Promise<Merchant | undefined> {
  "use cache";
  cacheLife("minutes");
  const { data: row } = await adminDb()!
    .from("merchants")
    .select(MERCHANT_COLUMNS)
    .eq("slug", slug)
    .eq("status", "active")
    .maybeSingle<MerchantRow>();
  if (!row) return undefined;
  cacheTag(merchantCacheTag(row.id));
  return merchantFromRow(row);
}

// ------------------------------------------------------------ public API

/**
 * Single place that turns a public tag token into a merchant.
 * Ownership is always derived here on the server, never from client input.
 */
export async function resolveTag(token: string): Promise<TagResolution> {
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(token)) return { ok: false, reason: "not_found" };
  return adminDb() ? resolveTagFromDb(token) : resolveDemoTag(token);
}

/**
 * Uncached lookup for APIs that act on the answer (AI generation, events):
 * a paused tag or an edited menu must take effect on the very next request.
 */
export async function resolveTagFresh(token: string): Promise<TagResolution> {
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(token)) return { ok: false, reason: "not_found" };
  return adminDb() ? queryTag(token) : resolveDemoTag(token);
}

export async function getMerchantBySlug(slug: string): Promise<Merchant | undefined> {
  if (!/^[a-z0-9-]{3,60}$/.test(slug)) return undefined;
  if (adminDb()) return merchantBySlugFromDb(slug);
  return demoMerchants.find((m) => m.slug === slug && m.status === "active");
}

/** Known tokens/slugs to prerender. Must never be empty (Cache Components rule). */
export async function listTagTokens(): Promise<string[]> {
  const db = adminDb();
  if (db) {
    const { data } = await db.from("tags").select("token").eq("status", "active").limit(100);
    if (data?.length) return data.map((t) => t.token as string);
  }
  return demoTags.map((t) => t.token);
}

export async function listMerchantSlugs(): Promise<string[]> {
  const db = adminDb();
  if (db) {
    const { data } = await db.from("merchants").select("slug").eq("status", "active").limit(100);
    if (data?.length) return data.map((m) => m.slug as string);
  }
  return demoMerchants.map((m) => m.slug);
}

/** Demo shops linked from the home page. All of them are fictional. */
export function listDemoEntries() {
  return demoMerchants
    .filter((m) => m.status === "active")
    .map((m) => ({
      merchant: m,
      token: demoTags.find((t) => t.merchantId === m.id && t.status === "active")?.token,
    }))
    .filter((e): e is { merchant: Merchant; token: string } => Boolean(e.token));
}

/** Only fields that are safe to send to the browser. */
export function toPublicMerchant(m: Merchant) {
  return {
    slug: m.slug,
    isDemo: m.isDemo,
    businessType: m.businessType,
    name: m.name,
    cuisine: m.cuisine,
    tagline: m.tagline,
    address: m.address,
    accent: m.accent,
    google: m.google,
    photos: m.photos,
    hashtags: m.hashtags,
    dishes: m.dishes,
    highlights: m.highlights,
  };
}

export type PublicMerchant = ReturnType<typeof toPublicMerchant>;
