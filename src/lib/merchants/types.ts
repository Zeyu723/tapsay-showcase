/** Bilingual text. Chinese and English are both first-class in this product. */
export type Localized = { zh: string; en: string };

export type Locale = keyof Localized;

/** A thing the customer can tick: something they tried or something they noticed. */
export type ExperienceOption = {
  id: string;
  label: Localized;
};

/** Picks the customer wording, dashboard labels and AI prompt. See business.ts. */
export type BusinessType = "food" | "retail" | "leisure" | "service";

export type MerchantStatus = "active" | "paused";

export type Merchant = {
  id: string;
  /** Public, human-readable path segment for /m/[slug]. Not a secret. */
  slug: string;
  status: MerchantStatus;
  /** True while the data is hand-written demo data, not confirmed by the owner. */
  isDemo: boolean;
  businessType: BusinessType;
  name: Localized;
  /** Shop category shown to customers, e.g. "Specialty coffee" or "Gift shop". */
  cuisine: Localized;
  tagline: Localized;
  address: string;
  /** Tailwind-independent accent colour used on the merchant's pages. */
  accent: string;
  google: {
    /** Decimal CID from the Maps URL. Opens the place page. */
    cid: string;
    /** Optional Place ID (ChIJ...). When present we can open the "write a review" box directly. */
    placeId?: string;
  };
  /**
   * Storefront / product photos shown in the header carousel, in order.
   * Files live in public/merchants/<slug>/. Use the owner's own photos only.
   */
  photos: { src: string; alt: Localized }[];
  /** Hashtags the merchant wants on social posts, without the '#'. */
  hashtags: Localized;
  /** Things the customer can tick: dishes, products, activities or services. */
  dishes: ExperienceOption[];
  highlights: ExperienceOption[];
};

export type TagStatus = "active" | "paused";

/**
 * A physical NFC tag or printed QR. The token is written into the tag and never
 * changes; what it points at can be changed later without rewriting the tag.
 */
export type Tag = {
  /** Database id; absent for config-file demo tags. */
  id?: string;
  token: string;
  merchantId: string;
  status: TagStatus;
  label: string;
};
