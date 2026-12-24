import type { Metadata } from "next";
import Link from "next/link";
import { LogoMark } from "@/components/site/logo";

// Every dashboard page reads the login session, so it renders per request.
export const instant = false;

export const metadata: Metadata = { title: "商户后台 · TapSay" };

export default function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  return (
    <div className="mx-auto min-h-dvh w-full max-w-3xl px-4 pb-16 pt-4">
      <Link href="/dashboard" className="mb-4 inline-flex items-center gap-2 text-sm font-bold">
        <LogoMark className="h-6 w-auto" />
        TapSay
        <span className="font-normal text-muted">· 商户后台</span>
      </Link>
      {children}
    </div>
  );
}
