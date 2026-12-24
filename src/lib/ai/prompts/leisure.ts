import type { BusinessPrompt } from "./types";

export const leisurePrompt: BusinessPrompt = {
  kind: "leisure venue",
  item: "activity",
  items: "activities",
  rules: ["- Never mention gambling or playing for money."],
  angles: ["Start with the activity they liked most.", "Start with the feel of the place."],
  bannedPhrases: { zh: ["嗨翻天"], en: ["unforgettable"] },
  prohibited: /赌|下注|\b(gambl\w*|bets?|betting|casino)\b/gi,
};
