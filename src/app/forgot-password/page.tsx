import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/dashboard/auth-card";
import { ForgotPasswordForm } from "@/components/dashboard/reset-forms";

export const metadata: Metadata = { title: "忘记密码 · TapSay" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard title="忘记密码" intro="输入登录邮箱，我们会发一封重设密码的邮件。请在这个浏览器里打开邮件中的链接，链接只能用一次，要尽快打开。">
      <ForgotPasswordForm />
      <Link href="/login" className="mt-4 inline-block text-sm text-muted underline">
        ← 返回登录
      </Link>
    </AuthCard>
  );
}
