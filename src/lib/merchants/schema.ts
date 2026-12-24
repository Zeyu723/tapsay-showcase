import { z } from "zod";
import { BUSINESS_TYPES } from "./business";
import type { Merchant, Tag } from "./types";

/** Validation for merchant content, shared by the database mapper and the dashboard forms. */

const localized = (max: number) =>
  z.object({ zh: z.string().trim().min(1).max(max), en: z.string().trim().min(1).max(max) });

export const optionSchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,39}$/),
  label: localized(60),
});

export const optionsSchema = z.array(optionSchema).max(30);

export const photoSchema = z.object({
  src: z.string().max(500).refine((s) => s.startsWith("/") || s.startsWith("https://"), "must be https or a site path"),
  /** Storage object path when the photo was uploaded through the dashboard. */
  path: z.string().regex(/^[0-9a-f-]{36}\/[A-Za-z0-9_-]{16}\.(jpg|png|webp)$/).nullish(),
  alt: localized(80),
});

export const photosSchema = z.array(photoSchema).max(12);

/** Storage keys are generated from a database UUID and 12 random bytes. */
export function ownedPhotos(merchantId: string, value: unknown) {
  z.uuid().parse(merchantId);
  const photos = photosSchema.parse(value);
  if (photos.some(({ path }) => path && !path.startsWith(merchantId + "/"))) {
    throw new Error("Photo does not belong to this merchant");
  }
  return photos;
}

export type MerchantRow = {
  id: string;
  slug: string;
  status: "active" | "paused";
  is_demo: boolean;
  business_type: string;
  name_zh: string;
  name_en: string;
  cuisine_zh: string;
  cuisine_en: string;
  tagline_zh: string;
  tagline_en: string;
  address: string;
  accent: string;
  google_cid: string | null;
  google_place_id: string | null;
  hashtags_zh: string;
  hashtags_en: string;
  dishes: unknown;
  highlights: unknown;
  photos: unknown;
};

export type TagRow = {
  id: string;
  merchant_id: string;
  token: string;
  label: string;
  status: "active" | "paused";
  created_at?: string;
  archived_at?: string | null;
};

export const MERCHANT_COLUMNS =
  "id, slug, status, is_demo, business_type, name_zh, name_en, cuisine_zh, cuisine_en, tagline_zh, tagline_en, address, accent, google_cid, google_place_id, hashtags_zh, hashtags_en, dishes, highlights, photos";

/** Bad JSON in a row degrades to an empty list instead of breaking the page. */
function safe<T>(schema: z.ZodType<T>, value: unknown, fallback: T): T {
  const r = schema.safeParse(value);
  return r.success ? r.data : fallback;
}

export function merchantFromRow(r: MerchantRow): Merchant {
  return {
    id: r.id,
    slug: r.slug,
    status: r.status,
    isDemo: r.is_demo,
    businessType: safe(z.enum(BUSINESS_TYPES), r.business_type, "food"),
    name: { zh: r.name_zh, en: r.name_en },
    cuisine: { zh: r.cuisine_zh, en: r.cuisine_en },
    tagline: { zh: r.tagline_zh, en: r.tagline_en },
    address: r.address,
    accent: r.accent,
    google: { cid: r.google_cid ?? "", placeId: r.google_place_id ?? undefined },
    photos: safe(photosSchema, r.photos, []).map((p) => ({ src: p.src, alt: p.alt })),
    hashtags: { zh: r.hashtags_zh, en: r.hashtags_en },
    dishes: safe(optionsSchema, r.dishes, []),
    highlights: safe(optionsSchema, r.highlights, []),
  };
}

export function tagFromRow(r: TagRow): Tag {
  return { id: r.id, token: r.token, merchantId: r.merchant_id, status: r.status, label: r.label };
}
