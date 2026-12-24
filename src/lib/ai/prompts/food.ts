import type { BusinessPrompt } from "./types";

export const foodPrompt: BusinessPrompt = {
  kind: "restaurant or café",
  item: "dish",
  items: "dishes",
  rules: [],
  angles: ["Start with the dish they liked most.", "Start with the overall impression, then one dish."],
  bannedPhrases: { zh: ["味蕾"], en: ["taste buds"] },
};
