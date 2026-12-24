import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { isDatabaseConfigured, supabaseUrl } from "./config";

/**
 * Privileged client (secret key, bypasses RLS). Only for server code that has
 * already decided what the caller may see: resolving public tag tokens,
 * writing events, reserving AI quota, and uploads after a membership check.
 * Never use it to answer "what can this logged-in user read" — use the
 * session client for that, so RLS applies.
 */
let cached: SupabaseClient | null = null;

export function adminDb(): SupabaseClient | null {
  if (!isDatabaseConfigured()) return null;
  cached ??= createClient(supabaseUrl()!, process.env.SUPABASE_SECRET_KEY!.trim(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return cached;
}
