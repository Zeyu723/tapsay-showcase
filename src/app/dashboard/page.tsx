import Link from "next/link";
import { redirect } from "next/navigation";
import { listMyMerchants } from "@/lib/dashboard/access";
import { signOut } from "./actions";

export default async function DashboardHome() {
  const merchants = await listMyMerchants();
  if (merchants.length === 1) redirect(`/dashboard/${merchants[0].slug}`);

  return (
    <div>
      <h1 className="text-2xl font-bold">我的店铺</h1>
      {merchants.length === 0 ? (
        <p className="mt-4 text-muted">这个账号还没有关联店铺。请联系管理员开通。</p>
      ) : (
        <ul className="mt-4 space-y-2">
          {merchants.map((m) => (
            <li key={m.slug}>
              <Link href={`/dashboard/${m.slug}`} className="block rounded-xl border border-line bg-surface px-4 py-3">
                <span className="font-semibold">{m.name_zh}</span> <span className="text-muted">{m.name_en}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <form action={signOut} className="mt-8">
        <button className="text-sm text-muted underline">退出登录</button>
      </form>
    </div>
  );
}

// Reads the login session on every request (see dashboard/layout.tsx).
export const instant = false;
