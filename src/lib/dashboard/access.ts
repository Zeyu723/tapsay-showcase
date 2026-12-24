import "server-only";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { MERCHANT_COLUMNS, merchantFromRow, type MerchantRow } from "../merchants/schema";
import { sessionDb } from "../db/session";

export type Role = "owner" | "editor" | "viewer";

/** The logged-in user, or a redirect to /login. Always verified with Supabase. */
export async function requireUser() {
  // Session checks compare token expiry with the current time, so they must
  // run per request, never during prerendering.
  await connection();
  const db = await sessionDb();
  if (!db) redirect("/login?e=setup");
  const { data } = await db.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) redirect("/login");
  const metadata = claims.user_metadata as { password_changed?: boolean } | undefined;
  return {
    db,
    userId: claims.sub,
    sessionId: typeof claims.session_id === "string" ? claims.session_id : undefined,
    email: (claims.email as string | undefined) ?? "",
    // Only drives a reminder banner, so it's fine that users can edit their metadata.
    passwordChanged: metadata?.password_changed === true,
  };
}

/** Merchants this user belongs to (RLS limits the rows). */
export async function listMyMerchants() {
  const { db, userId } = await requireUser();
  const { data } = await db
    .from("merchant_members")
    .select("role, merchants (slug, name_zh, name_en, status)")
    .eq("user_id", userId);
  return (data ?? []).flatMap((m) => {
    const merchant = (Array.isArray(m.merchants) ? m.merchants[0] : m.merchants) as
      | { slug: string; name_zh: string; name_en: string; status: string }
      | null;
    return merchant ? [{ role: m.role as Role, ...merchant }] : [];
  });
}

/**
 * Loads a merchant by slug for the logged-in user and their role.
 * RLS means a non-member simply gets no row → 404 (no hint that it exists).
 */
export async function requireMerchant(slug: string, need: Role[] = ["owner", "editor", "viewer"]) {
  const { db, userId, email, passwordChanged } = await requireUser();
  const { data: row } = await db.from("merchants").select(MERCHANT_COLUMNS).eq("slug", slug).maybeSingle<MerchantRow>();
  if (!row) notFound();
  const { data: member } = await db
    .from("merchant_members")
    .select("role")
    .eq("merchant_id", row.id)
    .eq("user_id", userId)
    .maybeSingle<{ role: Role }>();
  if (!member || !need.includes(member.role)) notFound();
  return { db, userId, email, passwordChanged, role: member.role, row, merchant: merchantFromRow(row) };
}

export const canEdit = (role: Role) => role === "owner" || role === "editor";
