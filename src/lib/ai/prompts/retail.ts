import type { BusinessPrompt } from "./types";

export const retailPrompt: BusinessPrompt = {
  kind: "shop",
  item: "product",
  items: "products",
  rules: ["- Never claim that a product treats or cures a health condition."],
  angles: ["Start with the product they liked most.", "Start with what browsing the shop was like."],
  bannedPhrases: { zh: ["物超所值"], en: ["must-have"] },
  prohibited: /治疗|治愈|疗效|\b(cures?|cured|heals?|remed(?:y|ies))\b/gi,
};
