import type { Locale } from "../../merchants/types";

/** The part of the AI prompt that changes with the kind of shop. */
export type BusinessPrompt = {
  /** What kind of place the customer visited. */
  kind: string;
  /** What the customer ticks, singular and plural. */
  item: string;
  items: string;
  /** Hard rules only this kind of shop needs. */
  rules: string[];
  /** Ways to frame the same facts. They change emphasis, never add facts. */
  angles: string[];
  /** Clichés of this trade, on top of the shared list in style.ts. */
  bannedPhrases: Record<Locale, string[]>;
  /** Words a post must never contain, even if the customer wrote them. Needs the g flag. */
  prohibited?: RegExp;
};
