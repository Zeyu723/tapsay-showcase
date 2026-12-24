/**
 * Runs once when the server starts. If a security setting is missing or invalid this
 * throws: Next.js logs the reason and answers every request with a 500, so a
 * misconfigured deployment fails its first health check instead of running unprotected.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const [{ rateLimitSalt }, { checkedPolicy }] = await Promise.all([import("./lib/rate-limit-salt"), import("./lib/client-ip")]);
  rateLimitSalt();
  checkedPolicy();
}
