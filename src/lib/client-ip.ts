import { isIP } from "node:net";

/**
 * Which client address to believe, for rate limiting.
 *
 * X-Forwarded-For is a list that each proxy appends to: "client, proxy1, proxy2".
 * Whoever sends the request can put anything at the start of it, so the FIRST
 * entry is attacker-controlled: trusting it gives every request a fresh
 * rate-limit bucket. Only entries added by our own proxies, counted from the
 * RIGHT, mean anything.
 *
 * Policy, first match wins:
 *
 * 1. TRUSTED_IP_HEADER=<name>   One header that the hosting platform always
 *    overwrites (e.g. x-vercel-forwarded-for, cf-connecting-ip). Assumes clients
 *    cannot reach the app without passing through that platform.
 * 2. TRUSTED_PROXY_HOPS=<n>     n proxies of ours each append to
 *    X-Forwarded-For, so the client is the n-th entry from the right.
 *    0 means "no proxy": X-Forwarded-For is ignored.
 * 3. Running on Vercel (VERCEL=1)   Same as 1 with x-vercel-forwarded-for.
 * 4. Otherwise no header is trusted.
 *
 * Production requires a trusted ingress unless explicitly running a local demo.
 * Only the demo may share a bucket. Proxy counts require a fixed, isolated chain.
 */
export const UNKNOWN_IP = "unknown";

export type IpPolicy = { kind: "header"; name: string } | { kind: "hops"; hops: number };

export function ipPolicy(env: Record<string, string | undefined> = process.env): IpPolicy {
  const name = env.TRUSTED_IP_HEADER?.trim().toLowerCase();
  if (name) {
    if (!/^[a-z0-9-]+$/.test(name)) throw new Error("TRUSTED_IP_HEADER is not a valid header name");
    // A list header has no single trustworthy value; its position must be stated.
    if (name === "x-forwarded-for") throw new Error("Use TRUSTED_PROXY_HOPS, not TRUSTED_IP_HEADER, for x-forwarded-for");
    return { kind: "header", name };
  }
  const hops = env.TRUSTED_PROXY_HOPS?.trim();
  if (hops) {
    if (!/^\d{1,2}$/.test(hops)) throw new Error("TRUSTED_PROXY_HOPS must be a whole number from 0 to 99");
    return { kind: "hops", hops: Number(hops) };
  }
  if (env.VERCEL === "1") return { kind: "header", name: "x-vercel-forwarded-for" };
  return { kind: "hops", hops: 0 };
}

/** Accepts "1.2.3.4", "1.2.3.4:5678", "2001:db8::1" and "[2001:db8::1]:443". */
function parseIp(raw: string | null | undefined): string {
  let value = raw?.trim().toLowerCase() ?? "";
  value = /^\[([^\]]+)\](?::\d+)?$/.exec(value)?.[1] ?? /^(\d+\.\d+\.\d+\.\d+):\d+$/.exec(value)?.[1] ?? value;
  // The same IPv4 client can appear in IPv4-mapped IPv6 form.
  if (value.startsWith("::ffff:") && isIP(value.slice(7)) === 4) value = value.slice(7);
  return isIP(value) ? value : UNKNOWN_IP;
}

export function checkedPolicy(): IpPolicy {
  const policy = ipPolicy();
  if (policy.kind === "hops" && !policy.hops && process.env.NODE_ENV !== "development" &&
      process.env.NODE_ENV !== "test" && process.env.LOCAL_DEMO !== "1") {
    throw new Error("Configure TRUSTED_IP_HEADER or TRUSTED_PROXY_HOPS for production");
  }
  return policy;
}

/** Null means reject before spending quota, writing events or calling Auth. */
export function limitAddress(headers: Pick<Headers, "get">): string | null {
  let policy: IpPolicy;
  try {
    policy = checkedPolicy();
  } catch {
    console.error("[rate-limit] invalid trusted ingress configuration");
    return null;
  }
  if (policy.kind === "hops" && policy.hops === 0) return "local-demo";
  const ip = clientIp(headers, policy);
  if (ip !== UNKNOWN_IP) return ip;
  console.error("[rate-limit] missing or invalid trusted client address");
  return null;
}

export function clientIp(headers: Pick<Headers, "get">, policy: IpPolicy): string {
  // A comma-separated value in a single-value header is not an IP, so it's rejected.
  if (policy.kind === "header") return parseIp(headers.get(policy.name));
  if (policy.hops === 0) return UNKNOWN_IP;
  const chain = (headers.get("x-forwarded-for") ?? "").split(",");
  // Shorter than expected: the request skipped a proxy, so nothing in it is trusted.
  return parseIp(chain[chain.length - policy.hops]);
}
