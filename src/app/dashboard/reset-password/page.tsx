import Link from "next/link";
import { cookies } from "next/headers";
import { NewPasswordForm } from "@/components/dashboard/reset-forms";
import { verifyRecovery } from "@/lib/dashboard/recovery";
import { requireUser } from "@/lib/dashboard/access";
import { RESET_COOKIE, RESET_MINUTES } from "@/lib/dashboard/reset";

export default async function ResetPasswordPage() {
  const { email, userId, sessionId } = await requireUser();
  const allowed = verifyRecovery((await cookies()).get(RESET_COOKIE)?.value, { userId, sessionId });
  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-2xl font-bold">设置新密码</h1>
      <p className="mt-1 text-sm text-muted">{email}</p>
      {allowed ? (
        <>
          <p className="mt-2 text-sm text-muted">请在 {RESET_MINUTES} 分钟内设置好。</p>
          <NewPasswordForm />
        </>
      ) : (
        <p className="mt-4 text-sm">
          重设链接已过期。
          <Link href="/forgot-password" className="underline">
            重新申请
          </Link>
          ，或者
          <Link href="/dashboard/account" className="underline">
            用旧密码修改
          </Link>
          。
        </p>
      )}
    </div>
  );
}

// Reads the login session on every request (see dashboard/layout.tsx).
export const instant = false;
