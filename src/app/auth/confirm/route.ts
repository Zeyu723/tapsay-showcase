import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { sessionDb } from "@/lib/db/session";
import { RESET_COOKIE, RESET_MINUTES, RESET_PATH } from "@/lib/dashboard/reset";
import { issueRecovery, recoveryConfigured } from "@/lib/dashboard/recovery";

// Only a verified recovery OTP authorises a reset. A caller-supplied redirect
// target on a generic sign-in callback cannot attest to the purpose.
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const token = params.get("token_hash");
  const expired = "/forgot-password/expired";
  if (!token || params.get("type") !== "recovery" || !recoveryConfigured()) redirect(expired);
  const db = await sessionDb();
  if (!db) redirect("/login");
  const { data, error } = await db.auth.verifyOtp({ type: "recovery", token_hash: token });
  if (error || !data.session || !data.user) redirect(expired);
  const verified = await db.auth.getClaims(data.session.access_token);
  const claims = verified.data?.claims;
  if (!claims || claims.sub !== data.user.id || typeof claims.session_id !== "string") redirect(expired);

  const grant = issueRecovery({ userId: claims.sub, sessionId: claims.session_id });
  (await cookies()).set(RESET_COOKIE, grant, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: RESET_MINUTES * 60,
  });
  redirect(RESET_PATH);
}
