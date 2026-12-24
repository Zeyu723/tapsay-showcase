import type { EmailOtpType } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { sessionDb } from "@/lib/db/session";
import { RESET_COOKIE, RESET_MINUTES, RESET_PATH } from "@/lib/dashboard/reset";

/**
 * Where links in Supabase emails land. Handles both link styles:
 * - token_hash (our email template; works even if the email is opened on another device)
 * - code (Supabase's default template; only works in the browser that asked for it)
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const tokenHash = params.get("token_hash");
  const type = params.get("type") as EmailOtpType | null;
  const code = params.get("code");
  const db = await sessionDb();
  if (!db) redirect("/login");

  let ok = false;
  let recovery = false;
  if (tokenHash && type === "recovery") {
    ok = !(await db.auth.verifyOtp({ type, token_hash: tokenHash })).error;
    recovery = true;
  } else if (code) {
    ok = !(await db.auth.exchangeCodeForSession(code)).error;
    recovery = params.get("next") === RESET_PATH;
  }
  if (!ok) redirect("/forgot-password/expired");

  if (recovery) {
    (await cookies()).set(RESET_COOKIE, "1", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: RESET_MINUTES * 60,
    });
    redirect(RESET_PATH);
  }
  redirect("/dashboard");
}
