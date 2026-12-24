import "server-only";
import type { Merchant } from "../merchants/types";
import { buildMessages, cleanDraft, correctionMessage, firstLine } from "./prompt";
import { AiError, complete, readAiConfig } from "./provider";
import type { GenerateRequest, GenerateResponse } from "./schema";
import { findBannedPhrases, findInventedClaims, findMissingDishes, findProhibitedClaims } from "./style";
import { templateDraft } from "./template";

/*
 * State kept in this server process's memory:
 * - idempotency results by requestId, so a double tap gets the same draft
 * - recent openings per merchant (anti-repetition)
 * Serverless instances don't share memory, so this is only the fast path. The
 * guarantee across instances is claimRequest, an atomic insert in Postgres.
 */
const IDEMPOTENCY_TTL_MS = 10 * 60 * 1000;
const inflight = new Map<string, { at: number; result: Promise<GenerateResponse> }>();
const recentByMerchant = new Map<string, string[]>();
const RECENT_KEEP = 6;

function sweep(now: number) {
  for (const [k, v] of inflight) if (now - v.at > IDEMPOTENCY_TTL_MS) inflight.delete(k);
}

function rememberOpening(merchantId: string, text: string) {
  const line = firstLine(text);
  if (!line) return;
  const list = recentByMerchant.get(merchantId) ?? [];
  list.unshift(line);
  recentByMerchant.set(merchantId, list.slice(0, RECENT_KEEP));
}

/** Another server instance already handled this requestId (retry or double tap). */
export class DuplicateRequestError extends Error {}

type Resolved = {
  merchant: Merchant;
  dishes: string[];
  highlights: string[];
  /** Claim this requestId across all server instances. Defaults to always allowed. */
  claimRequest?: () => Promise<boolean>;
  /** Reserve one unit of the merchant's monthly AI quota. Defaults to always allowed. */
  reserveAi?: () => Promise<boolean>;
  /** Runs once per requestId after the draft is ready (e.g. analytics). */
  onResult?: (r: GenerateResponse) => Promise<void>;
};

async function run(req: GenerateRequest, ctx: Resolved): Promise<GenerateResponse> {
  const { merchant } = ctx;
  if (ctx.claimRequest && !(await ctx.claimRequest())) throw new DuplicateRequestError();

  // A note with content this shop can't publish never reaches the model: told to
  // drop it, the model still hints at it or warns readers off the product.
  const note = findProhibitedClaims(req.note, merchant.businessType).length ? "" : req.note;
  const base = {
    merchant,
    platform: req.platform,
    language: req.language,
    dishes: ctx.dishes,
    highlights: ctx.highlights,
    note,
  };

  const config = readAiConfig();
  if (!config) {
    return {
      requestId: req.requestId,
      draft: templateDraft(base),
      source: "template",
      fallbackReason: "not_configured",
    };
  }

  // Reserved inside the idempotent run, so a retried requestId never counts twice.
  if (ctx.reserveAi && !(await ctx.reserveAi())) {
    return { requestId: req.requestId, draft: templateDraft(base), source: "template", fallbackReason: "quota" };
  }

  try {
    const { messages } = buildMessages({
      ...base,
      recentOpenings: recentByMerchant.get(merchant.id) ?? [],
    });
    const opts = { temperature: 1, maxTokens: 500 };
    let result = await complete(config, messages, opts);
    let draft = cleanDraft(result.text);

    // One controlled retry if the model invented circumstances, wrote something
    // not allowed for this shop, or skipped an item the customer picked. Keep the
    // rewrite only if it is no worse.
    const customerFacts = [note, ...ctx.highlights, ...ctx.dishes].join(" ");
    const check = (text: string) => ({
      invented: [
        ...findInventedClaims(text, customerFacts),
        ...findProhibitedClaims(text, merchant.businessType),
      ],
      missing: findMissingDishes(text, ctx.dishes, req.language),
    });
    const first = check(draft);
    if (first.invented.length || first.missing.length) {
      const retry = await complete(
        config,
        [...messages, { role: "assistant", content: draft }, correctionMessage(first)],
        opts,
      );
      const retryDraft = cleanDraft(retry.text);
      const second = check(retryDraft);
      console.info("[ai] rewrote draft", { requestId: req.requestId, first, second });
      const score = (c: typeof first) => c.invented.length + c.missing.length;
      if (score(second) <= score(first)) {
        draft = retryDraft;
        result = {
          ...retry,
          inputTokens: (result.inputTokens ?? 0) + (retry.inputTokens ?? 0),
          outputTokens: (result.outputTokens ?? 0) + (retry.outputTokens ?? 0),
        };
      }
    }

    // Never hand out a post that breaks the shop's hard rule, however good it is.
    if (findProhibitedClaims(draft, merchant.businessType).length) {
      return { requestId: req.requestId, draft: templateDraft(base), source: "template", fallbackReason: "ai_error" };
    }

    const banned = findBannedPhrases(draft, req.language, merchant.businessType);
    if (banned.length) {
      // Logged for prompt tuning; the draft is still usable and editable.
      console.info("[ai] draft contains banned phrases", { requestId: req.requestId, banned });
    }
    rememberOpening(merchant.id, draft);
    console.info("[ai] generated", {
      requestId: req.requestId,
      merchant: merchant.id,
      platform: req.platform,
      model: result.model,
      inputTokens: result.inputTokens,
      outputTokens: result.outputTokens,
    });
    return { requestId: req.requestId, draft, source: "ai" };
  } catch (err) {
    console.warn("[ai] generation failed, using template", {
      requestId: req.requestId,
      kind: err instanceof AiError ? err.kind : "unknown",
      status: err instanceof AiError ? err.status : undefined,
    });
    return {
      requestId: req.requestId,
      draft: templateDraft(base),
      source: "template",
      fallbackReason: "ai_error",
    };
  }
}

/** Same requestId → same result, so a double tap or retry never pays twice. */
export function generateDraft(req: GenerateRequest, ctx: Resolved): Promise<GenerateResponse> {
  const now = Date.now();
  sweep(now);
  const key = `${ctx.merchant.id}:${req.requestId}`;
  const existing = inflight.get(key);
  if (existing) return existing.result;
  const result = run(req, ctx).then(async (r) => {
    await ctx.onResult?.(r).catch(() => {});
    return r;
  });
  inflight.set(key, { at: now, result });
  return result;
}
