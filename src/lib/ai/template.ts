import { businessWording } from "../merchants/business";
import type { Locale, Merchant } from "../merchants/types";
import type { PlatformId } from "../platforms";
import type { Rng } from "./prompt";
import { findProhibitedClaims, platformUsesHashtags } from "./style";

/**
 * Fallback when no AI key is configured or the AI call fails.
 * Always labelled "template" in the UI. Uses only what the customer picked.
 */

type Parts = { name: string; dishes: string[]; highlights: string[]; note: string; zhVerb: string; enLead: string };

function pick<T>(items: readonly T[], rng: Rng): T {
  return items[Math.floor(rng() * items.length) % items.length];
}

function joinList(items: string[], language: Locale): string {
  if (language === "zh") return items.join("、");
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function zhBody(p: Parts, rng: Rng): string {
  const lines: string[] = [];
  if (p.dishes.length) {
    lines.push(
      pick(
        [
          `在${p.name}${p.zhVerb}${joinList(p.dishes, "zh")}`,
          `今天去的${p.name}，${p.zhVerb}${joinList(p.dishes, "zh")}`,
          `${p.name}的${p.dishes[0]}，印象不错`,
        ],
        rng,
      ),
    );
  } else {
    lines.push(pick([`去了趟${p.name}`, `${p.name}打卡`], rng));
  }
  if (p.highlights.length) lines.push(`${joinList(p.highlights, "zh")}`);
  if (p.note) lines.push(p.note);
  return lines.join("\n");
}

function enBody(p: Parts, rng: Rng): string {
  const lines: string[] = [];
  if (p.dishes.length) {
    lines.push(
      pick(
        [
          `${p.enLead} the ${joinList(p.dishes, "en").toLowerCase()} at ${p.name}.`,
          `${p.name}: ${joinList(p.dishes, "en").toLowerCase()}.`,
          `Went to ${p.name} for the ${p.dishes[0].toLowerCase()}.`,
        ],
        rng,
      ),
    );
  } else {
    lines.push(`Dropped into ${p.name}.`);
  }
  if (p.highlights.length) lines.push(`${joinList(p.highlights, "en")}.`);
  if (p.note) lines.push(p.note);
  return lines.join(" ");
}

function hashtags(merchant: Merchant, language: Locale): string {
  const name = merchant.name[language].replace(/\s+/g, "");
  const tags = [name, ...merchant.hashtags[language].split(/\s+/).filter(Boolean)].slice(0, 5);
  return tags.map((t) => `#${t}`).join(" ");
}

export function templateDraft(args: {
  merchant: Merchant;
  platform: PlatformId;
  language: Locale;
  dishes: string[];
  highlights: string[];
  note: string;
  rng?: Rng;
}): string {
  const rng = args.rng ?? Math.random;
  const parts: Parts = {
    name: args.merchant.name[args.language],
    dishes: args.dishes,
    highlights: args.highlights,
    // A post must never carry words this shop is not allowed to show.
    note: findProhibitedClaims(args.note, args.merchant.businessType).length ? "" : args.note.trim(),
    ...businessWording[args.merchant.businessType].template,
  };
  const body = args.language === "zh" ? zhBody(parts, rng) : enBody(parts, rng);

  if (args.platform === "xiaohongshu") {
    const title =
      args.language === "zh"
        ? `${parts.name}｜${parts.dishes[0] ?? "打卡"}`
        : `${parts.name} | ${parts.dishes[0] ?? "visit"}`;
    return `${title}\n\n${body}\n\n${hashtags(args.merchant, args.language)}`;
  }
  if (platformUsesHashtags(args.platform)) {
    return `${body}\n\n${hashtags(args.merchant, args.language)}`;
  }
  return body;
}
