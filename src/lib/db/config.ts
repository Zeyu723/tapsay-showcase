/**
 * Supabase settings. When they're missing the app runs on the demo config
 * file (src/lib/merchants/data.ts), so local demos never depend on a database.
 */
export function supabaseUrl(): string | undefined {
  return process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || undefined;
}

export function supabasePublishableKey(): string | undefined {
  return process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || undefined;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(supabaseUrl() && supabasePublishableKey() && process.env.SUPABASE_SECRET_KEY?.trim());
}
