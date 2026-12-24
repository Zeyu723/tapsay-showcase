import Link from "next/link";
import { DashboardNav } from "@/components/dashboard/nav";
import { requireMerchant } from "@/lib/dashboard/access";
import { signOut } from "../actions";

export default async function MerchantLayout({ children, params }: LayoutProps<"/dashboard/[slug]">) {
  const { slug } = await params;
  const { merchant, role, email, passwordChanged } = await requireMerchant(slug);
  return (
    // Dashboard pages use TapSay's colours; the shop's own colour is only for its customer pages.
    <div>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">
            {merchant.name.zh} <span className="text-base font-normal text-muted">{merchant.name.en}</span>
          </h1>
          {merchant.status === "paused" && (
            <p className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
              店铺已暂停，顾客页面不可用
            </p>
          )}
        </div>
        <div className="text-right text-xs text-muted">
          <div>
            {email} · {role === "owner" ? "店主" : role === "editor" ? "编辑" : "只读"}
          </div>
          <div className="mt-1 flex justify-end gap-3">
            <Link href="/dashboard/account" className="underline">
              修改密码
            </Link>
            <Link href={`/m/${merchant.slug}`} target="_blank" className="underline">
              查看店铺页
            </Link>
            <form action={signOut}>
              <button className="underline">退出</button>
            </form>
          </div>
        </div>
      </header>
      {!passwordChanged && (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          你还在使用开通时的密码，请先
          <Link href="/dashboard/account" className="mx-1 font-semibold underline">
            修改密码
          </Link>
          。
        </p>
      )}
      <DashboardNav slug={merchant.slug} />
      <div className="mt-6 space-y-6">{children}</div>
    </div>
  );
}

// Reads the login session on every request (see dashboard/layout.tsx).
export const instant = false;
