import Link from "next/link";
import { PasswordForm } from "@/components/dashboard/password-form";
import { requireUser } from "@/lib/dashboard/access";

export const instant = false;

export default async function AccountPage() {
  const { email } = await requireUser();
  return (
    <div className="mx-auto max-w-md">
      <Link href="/dashboard" className="text-sm text-muted">
        ← 返回后台
      </Link>
      <h1 className="mt-4 text-2xl font-bold">修改密码</h1>
      <p className="mt-1 text-sm text-muted">{email}</p>
      <PasswordForm />
    </div>
  );
}
