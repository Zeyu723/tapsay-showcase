import type { BusinessPrompt } from "./types";

export const servicePrompt: BusinessPrompt = {
  kind: "service business, such as a salon or studio",
  item: "service",
  items: "services",
  rules: ["- Don't invent results of the service."],
  angles: ["Start with the service they were happiest with.", "Start with how the appointment went."],
  bannedPhrases: { zh: ["焕然一新"], en: ["life-changing"] },
};
