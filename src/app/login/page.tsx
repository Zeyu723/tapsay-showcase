import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/components/dashboard/auth-card";
import { LoginForm } from "@/components/dashboard/login-form";

export const metadata: Metadata = { title: "商户登录 · TapSay" };

export default function LoginPage() {
  return (
    <AuthCard title="商户后台登录" intro="账号由管理员开通。">
      <LoginForm />
      <Link href="/forgot-password" className="mt-4 inline-block text-sm text-muted underline">
        忘记密码？
      </Link>
    </AuthCard>
  );
}
