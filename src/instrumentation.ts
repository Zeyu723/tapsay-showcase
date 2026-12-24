/**
 * Runs once when the server starts. If a security setting is missing or invalid this
 * throws: Next.js logs the reason and answers every request with a 500, so a
 * misconfigured deployment fails its first health check instead of running unprotected.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const [{ rateLimitSalt }, { ipPolicy }] = await Promise.all([import("./lib/rate-limit-salt"), import("./lib/client-ip")]);
  rateLimitSalt();
  const policy = ipPolicy();
  if (process.env.NODE_ENV === "production" && policy.kind === "hops" && policy.hops === 0) {
    console.warn(
      "[rate-limit] No trusted proxy is configured, so all visitors share one per-IP limit. Set TRUSTED_IP_HEADER or TRUSTED_PROXY_HOPS.",
    );
  }
}
