import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/dashboard/auth-card";
import { ForgotPasswordForm } from "@/components/dashboard/reset-forms";

export const metadata: Metadata = { title: "链接已失效 · TapSay" };

export default function ResetLinkExpiredPage() {
  return (
    <AuthCard
      title="链接已失效"
      intro="重设链接只能用一次，过一段时间也会失效，而且要在申请的同一个浏览器里打开。请重新申请，收到后点最新那封邮件里的链接。"
    >
      <ForgotPasswordForm />
      <Link href="/login" className="mt-4 inline-block text-sm text-muted underline">
        ← 返回登录
      </Link>
    </AuthCard>
  );
}
