import type { BusinessType, Locale } from "../merchants/types";
import type { PlatformId } from "../platforms";
import { businessPrompts } from "./prompts";

/** Rough shape of a post on each platform (generic demo wording). */
export const platformStyle: Record<PlatformId, string> = {
  xiaohongshu: "a RedNote post with a short title, a blank line, a short body and hashtags on the last line.",
  google: "a Google Maps review of 2 to 4 plain sentences. No title and no star rating.",
  instagram: "a short Instagram caption with hashtags on the last line.",
  tiktok: "a one-sentence TikTok caption with hashtags.",
  douyin: "a one-sentence Douyin caption with hashtags.",
  facebook: "a friendly Facebook post of 2 or 3 sentences.",
  whatsapp: "a casual one-sentence WhatsApp message to a friend.",
};

export function platformUsesHashtags(p: PlatformId): boolean {
  return p !== "google" && p !== "facebook" && p !== "whatsapp";
}

/** Sample of phrases that read as advertising. Checked after generation too. */
const commonBannedPhrases: Record<Locale, string[]> = {
  zh: ["不容错过", "强烈推荐", "总而言之"],
  en: ["hidden gem", "highly recommend", "look no further"],
};

export function bannedPhrasesFor(businessType: BusinessType, language: Locale): string[] {
  return [...commonBannedPhrases[language], ...businessPrompts[businessType].bannedPhrases[language]];
}

/**
 * Markers of made-up circumstances (company, meal time, visit history).
 * Allowed only when the customer's own note mentions the same idea.
 */
const inventedMarkers: { pattern: RegExp; label: string }[] = [
  { pattern: /两个人|一家人|\b(two of us|for two)\b/i, label: "party size" },
  { pattern: /朋友|同事|家人|\b(friends?|mates?|family|colleagues?)\b/i, label: "company" },
  { pattern: /午饭|晚饭|早餐|\b(lunch|dinner|breakfast|brunch)\b/i, label: "meal time" },
  { pattern: /第一次|下次|\b(first time|come back|next time)\b/i, label: "visit history" },
  { pattern: /昨天|周末|\b(yesterday|last week(end)?)\b/i, label: "visit time" },
];

/** Hashtags come from the shop's own list, so "#friends" says nothing about this customer. */
const hashtag = /[#＃]\S+/g;

export function findInventedClaims(draft: string, note: string): string[] {
  const body = draft.replace(hashtag, "");
  return inventedMarkers
    .filter(({ pattern }) => pattern.test(body) && !pattern.test(note))
    .map(({ pattern, label }) => `${label} (${body.match(pattern)?.[0]})`);
}

/** Words this kind of shop's post must never contain, even if the customer wrote them. */
export function findProhibitedClaims(text: string, businessType: BusinessType): string[] {
  const { prohibited } = businessPrompts[businessType];
  return prohibited ? [...new Set(text.match(prohibited) ?? [])] : [];
}

/** Generic words that don't identify a dish on their own. */
const genericDishWords = new Set(["with", "rice", "set", "signature", "sauce", "the", "and", "fried", "dry"]);

/**
 * Selected dishes the draft never names. Lenient on purpose: Chinese accepts
 * the full name or its last two characters (e.g. 红油馄饨 → 馄饨, minus a trailing
 * 饭/套餐); English accepts any distinctive word of the name (e.g. "wontons").
 */
export function findMissingDishes(draft: string, dishes: string[], language: Locale): string[] {
  const text = draft.toLowerCase();
  return dishes.filter((dish) => {
    if (language === "zh") {
      const core = dish.replace(/(套餐|饭)$/, "");
      const tail = core.length >= 3 ? core.slice(-2) : core;
      return !(text.includes(dish) || text.includes(core) || text.includes(tail));
    }
    const words = dish
      .toLowerCase()
      .split(/[^a-z]+/)
      .filter((w) => w.length >= 4 && !genericDishWords.has(w));
    if (words.length === 0) return !text.includes(dish.toLowerCase());
    return !words.some((w) => text.includes(w.replace(/s$/, "")));
  });
}

export function findBannedPhrases(text: string, language: Locale, businessType: BusinessType): string[] {
  const lower = text.toLowerCase();
  return bannedPhrasesFor(businessType, language).filter((p) => lower.includes(p.toLowerCase()));
}
