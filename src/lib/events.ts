import { z } from "zod";
import { platformIds } from "./platforms";

/**
 * Event vocabulary. Browser events are engagement estimates (they can be
 * faked); generation events are written by the server only.
 * share_intent = tapped "copy & open"; share_handoff = system share sheet
 * returned success. Neither means a post was actually published.
 */
export const browserEventTypes = [
  "landing_view",
  "share_start",
  "platform_select",
  "copy_text",
  "share_intent",
  "share_handoff",
  "referral_view",
  "merchant_link_click",
] as const;

export const serverEventTypes = ["generation_ai", "generation_template"] as const;

export type BrowserEventType = (typeof browserEventTypes)[number];
export type EventType = BrowserEventType | (typeof serverEventTypes)[number];

export const sessionIdSchema = z.string().regex(/^[A-Za-z0-9-]{8,64}$/);

export const browserEventSchema = z
  .object({
    type: z.enum(browserEventTypes),
    tagToken: z.string().regex(/^[A-Za-z0-9_-]{6,64}$/).optional(),
    slug: z.string().regex(/^[a-z0-9-]{3,60}$/).optional(),
    platform: z.enum(platformIds).optional(),
    sessionId: sessionIdSchema,
  })
  .refine((e) => Boolean(e.tagToken) !== Boolean(e.slug), "exactly one of tagToken or slug");

export type BrowserEvent = z.infer<typeof browserEventSchema>;
