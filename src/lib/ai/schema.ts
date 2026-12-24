import { z } from "zod";
import { platformIds } from "../platforms";

export const NOTE_MAX = 200;

export const generateRequestSchema = z.object({
  tagToken: z.string().min(6).max(64).regex(/^[A-Za-z0-9_-]+$/),
  platform: z.enum(platformIds),
  language: z.enum(["zh", "en"]),
  dishIds: z.array(z.string().max(40)).max(8),
  highlightIds: z.array(z.string().max(40)).max(8),
  note: z.string().max(NOTE_MAX).optional().default(""),
  requestId: z.uuid(),
  sessionId: z.string().regex(/^[A-Za-z0-9-]{8,64}$/).optional(),
});

export type GenerateRequest = z.infer<typeof generateRequestSchema>;

export type DraftSource = "ai" | "template";

export type GenerateResponse = {
  requestId: string;
  draft: string;
  source: DraftSource;
  /** Set when AI was attempted but failed and we fell back to a template. */
  fallbackReason?: "not_configured" | "ai_error" | "quota";
};

export type ApiError = {
  error: { code: string; message: string; requestId?: string };
};
