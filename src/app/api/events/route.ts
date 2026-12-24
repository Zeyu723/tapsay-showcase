import { limitAddress } from "@/lib/client-ip";
import { browserEventSchema } from "@/lib/events";
import { getMerchantBySlug, resolveTagFresh } from "@/lib/merchants";
import { hashForLimit, takeToken } from "@/lib/rate-limit";
import { recordEvent } from "@/lib/record-event";

const ok = () => new Response(null, { status: 204 });

/**
 * Whitelisted browser events. Ownership comes from the tag token or public slug;
 * the client never says which merchant an event belongs to. Always answers 204
 * (even when ignored) so the page never waits on or reacts to analytics.
 */
export async function POST(request: Request) {
  let json: unknown;
  try {
    // sendBeacon posts text/plain, so read text and parse.
    json = JSON.parse(await request.text());
  } catch {
    return ok();
  }
  const parsed = browserEventSchema.safeParse(json);
  if (!parsed.success) return ok();
  const e = parsed.data;

  const address = limitAddress(request.headers);
  if (!address) return ok();

  if (!(await takeToken(`ev:${hashForLimit(address)}`, 120, 600))) return ok();

  if (e.tagToken) {
    const r = await resolveTagFresh(e.tagToken);
    if (!r.ok) return ok();
    if (!(await takeToken(`ev-m:${r.merchant.id}`, 3000, 3600))) return ok();
    await recordEvent({
      merchantId: r.merchant.id,
      tagId: r.tag.id,
      type: e.type,
      platform: e.platform,
      sessionId: e.sessionId,
      source: "browser",
    });
  } else if (e.slug) {
    const m = await getMerchantBySlug(e.slug);
    if (!m) return ok();
    if (!(await takeToken(`ev-m:${m.id}`, 3000, 3600))) return ok();
    await recordEvent({ merchantId: m.id, type: e.type, platform: e.platform, sessionId: e.sessionId, source: "browser" });
  }
  return ok();
}
