import type { Locale, Localized } from "./merchants/types";

export const platformIds = [
  "xiaohongshu",
  "google",
  "instagram",
  "tiktok",
  "douyin",
  "facebook",
  "whatsapp",
] as const;

export type PlatformId = (typeof platformIds)[number];

export type Platform = {
  id: PlatformId;
  name: Localized;
  /** Language the draft is written in unless the customer switches it. */
  defaultLanguage: Locale;
  /** Featured platforms get the big buttons and the most polished flow. */
  featured: boolean;
  /** Short instruction shown after the text has been copied. */
  afterCopy: Localized;
  /**
   * Whether the hand-off link has been tested on real phones.
   * Unverified links are tried, and the page always shows a manual fallback.
   */
  handoffVerified: boolean;
};

export const platforms: Record<PlatformId, Platform> = {
  xiaohongshu: {
    id: "xiaohongshu",
    name: { zh: "小红书", en: "RedNote" },
    defaultLanguage: "zh",
    featured: true,
    afterCopy: {
      zh: "文案已复制。打开小红书，点底部「+」，选上你拍的照片，把文案粘贴进去就能发啦。",
      en: "Copied. Open RedNote, tap “+”, pick your photos and paste the text.",
    },
    handoffVerified: false,
  },
  google: {
    id: "google",
    name: { zh: "Google 地图评价", en: "Google Maps review" },
    defaultLanguage: "en",
    featured: true,
    afterCopy: {
      zh: "文案已复制。在 Google 地图里点「评价」→「写评价」，星级你自己选，再粘贴文字。",
      en: "Copied. In Google Maps tap Reviews → Write a review, choose your own stars, then paste.",
    },
    handoffVerified: false,
  },
  instagram: {
    id: "instagram",
    name: { zh: "Instagram", en: "Instagram" },
    defaultLanguage: "en",
    featured: false,
    afterCopy: {
      zh: "已复制。打开 Instagram 发帖或快拍，粘贴到文字说明里。",
      en: "Copied. Open Instagram, create a post or story and paste it as the caption.",
    },
    handoffVerified: false,
  },
  tiktok: {
    id: "tiktok",
    name: { zh: "TikTok", en: "TikTok" },
    defaultLanguage: "en",
    featured: false,
    afterCopy: {
      zh: "已复制。打开 TikTok 发视频时粘贴到描述里。",
      en: "Copied. Open TikTok and paste it into your video description.",
    },
    handoffVerified: false,
  },
  douyin: {
    id: "douyin",
    name: { zh: "抖音", en: "Douyin" },
    defaultLanguage: "zh",
    featured: false,
    afterCopy: {
      zh: "已复制。打开抖音发作品时粘贴到描述里。",
      en: "Copied. Open Douyin and paste it into your post description.",
    },
    handoffVerified: false,
  },
  facebook: {
    id: "facebook",
    name: { zh: "Facebook", en: "Facebook" },
    defaultLanguage: "en",
    featured: false,
    afterCopy: {
      zh: "已复制。Facebook 只能带上店铺链接，请把文案粘贴到帖子里。",
      en: "Copied. Facebook only takes the link, so paste the text into your post.",
    },
    handoffVerified: false,
  },
  whatsapp: {
    id: "whatsapp",
    name: { zh: "WhatsApp", en: "WhatsApp" },
    defaultLanguage: "en",
    featured: false,
    afterCopy: {
      zh: "已打开 WhatsApp，选好朋友再确认发送。",
      en: "WhatsApp is open. Pick a friend and confirm to send.",
    },
    handoffVerified: false,
  },
};

export const featuredPlatforms = platformIds.filter((id) => platforms[id].featured);
export const otherPlatforms = platformIds.filter((id) => !platforms[id].featured);

export function isPlatformId(value: string): value is PlatformId {
  return (platformIds as readonly string[]).includes(value);
}

type HandoffInput = {
  platform: PlatformId;
  text: string;
  referralUrl: string;
  google: { cid: string; placeId?: string };
};

/**
 * Where to send the customer after the text is copied.
 * None of these can pre-fill text into the target app except WhatsApp; the
 * customer always pastes and confirms the post themselves.
 */
export function handoffUrl({ platform, text, referralUrl, google }: HandoffInput): string {
  switch (platform) {
    case "google":
      return google.placeId
        ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(google.placeId)}`
        : google.cid
          ? `https://maps.google.com/?cid=${encodeURIComponent(google.cid)}`
          : "https://www.google.com/maps";
    case "xiaohongshu":
      return "https://www.xiaohongshu.com/";
    case "instagram":
      return "https://www.instagram.com/";
    case "tiktok":
      return "https://www.tiktok.com/";
    case "douyin":
      return "https://www.douyin.com/";
    case "facebook":
      return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(referralUrl)}`;
    case "whatsapp":
      return `https://wa.me/?text=${encodeURIComponent(`${text}\n\n${referralUrl}`)}`;
  }
}

/**
 * Custom URL schemes that open the installed app directly. Plain https links
 * for these apps usually stay in the browser (confirmed for RedNote on a real
 * phone). None of these schemes are officially documented; they come
 * from community lists and must be checked on iPhone and Android.
 */
const appSchemes: Partial<Record<PlatformId, string>> = {
  xiaohongshu: "xhsdiscover://home",
  douyin: "snssdk1128://",
  tiktok: "snssdk1233://",
  instagram: "instagram://app",
};

export function appUrl(platform: PlatformId): string | undefined {
  return appSchemes[platform];
}
