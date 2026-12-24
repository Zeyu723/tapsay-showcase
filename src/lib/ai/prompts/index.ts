import type { BusinessType } from "../../merchants/types";
import { foodPrompt } from "./food";
import { leisurePrompt } from "./leisure";
import { retailPrompt } from "./retail";
import { servicePrompt } from "./service";
import type { BusinessPrompt } from "./types";

/**
 * One prompt file per kind of shop. Rules shared by all of them live in ../prompt.ts.
 *
 * These are short generic DEMO prompts. The tuned production prompts, word lists
 * and per-industry rules are kept in the private commercial repository. The code
 * around them (input isolation, output checks, retry, fallback) is the real design.
 */
export const businessPrompts: Record<BusinessType, BusinessPrompt> = {
  food: foodPrompt,
  retail: retailPrompt,
  leisure: leisurePrompt,
  service: servicePrompt,
};
