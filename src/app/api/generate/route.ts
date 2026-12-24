import { DuplicateRequestError, generateDraft } from "@/lib/ai/generate";
import { generateRequestSchema, type ApiError } from "@/lib/ai/schema";
import { limitAddress } from "@/lib/client-ip";
import { resolveTagFresh } from "@/lib/merchants";
import { hashForLimit, takeToken } from "@/lib/rate-limit";
import { claimGenerationRequest, recordEvent, reserveAiGeneration } from "@/lib/record-event";

function error(status: number, code: string, message: string, requestId?: string) {
  const body: ApiError = { error: { code, message, requestId } };
  return Response.json(body, { status });
}

export async function POST(request: Request) {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    return error(400, "invalid_json", "Request body must be JSON");
  }

  const parsed = generateRequestSchema.safeParse(json);
  if (!parsed.success) return error(400, "invalid_input", "Invalid request");
  const req = parsed.data;

  const address = limitAddress(request.headers);
  if (!address) return error(503, "unavailable", "Service unavailable", req.requestId);

  // Ownership comes from the tag token, never from anything else the client sends.
  const tag = await resolveTagFresh(req.tagToken);
  if (!tag.ok) {
    return tag.reason === "paused"
      ? error(409, "tag_paused", "This tag is paused", req.requestId)
      : error(404, "tag_not_found", "Tag not found", req.requestId);
  }
  const { merchant } = tag;

  // Per-IP limit is loose on purpose: at a venue or meetup many phones share one
  // public IP. The per-merchant cap is what bounds AI spend.
  const ipKey = hashForLimit(address);
  if (!(await takeToken(`gen:${ipKey}`, 60, 600)) || !(await takeToken(`gen-m:${merchant.id}`, 300, 3600))) {
    return error(429, "rate_limited", "Too many requests", req.requestId);
  }

  // Only options this merchant actually configured are allowed into the prompt.
  const dishes = req.dishIds
    .map((id) => merchant.dishes.find((d) => d.id === id)?.label[req.language])
    .filter((x): x is string => Boolean(x));
  const highlights = req.highlightIds
    .map((id) => merchant.highlights.find((h) => h.id === id)?.label[req.language])
    .filter((x): x is string => Boolean(x));

  if (dishes.length !== req.dishIds.length || highlights.length !== req.highlightIds.length) {
    return error(400, "invalid_option", "Unknown option for this shop", req.requestId);
  }
  if (dishes.length + highlights.length === 0 && !req.note.trim()) {
    return error(400, "empty_input", "Pick at least one option", req.requestId);
  }

  // Per visit: 10 drafts an hour. Session ids can be faked, so the IP and
  // merchant limits above remain the real protection.
  if (req.sessionId && !(await takeToken(`gen-s:${merchant.id}:${req.sessionId}`, 10, 3600))) {
    return error(429, "visit_limit", "Too many drafts for this visit", req.requestId);
  }

  try {
    const result = await generateDraft(req, {
      merchant,
      dishes,
      highlights,
      claimRequest: () => claimGenerationRequest(merchant.id, req.requestId),
      reserveAi: () => reserveAiGeneration(merchant.id),
      onResult: (r) =>
        recordEvent({
          merchantId: merchant.id,
          tagId: tag.tag.id,
          type: r.source === "ai" ? "generation_ai" : "generation_template",
          platform: req.platform,
          sessionId: req.sessionId,
          source: "server",
        }),
    });
    return Response.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (err instanceof DuplicateRequestError) {
      return error(409, "duplicate_request", "This request was already processed", req.requestId);
    }
    throw err;
  }
}
