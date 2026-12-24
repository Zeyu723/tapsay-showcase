"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "", label: "数据" },
  { href: "/profile", label: "店铺资料" },
  { href: "/menu", label: "选项与印象" },
  { href: "/photos", label: "照片" },
  { href: "/tags", label: "NFC 与二维码" },
];

export function DashboardNav({ slug }: { slug: string }) {
  const path = usePathname();
  const base = `/dashboard/${slug}`;
  return (
    <nav className="-mx-4 mt-5 overflow-x-auto px-4">
      <ul className="flex gap-2 whitespace-nowrap">
        {tabs.map((t) => {
          const href = base + t.href;
          const active = path === href || (t.href !== "" && path.startsWith(`${href}/`));
          return (
            <li key={t.href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`block rounded-full px-4 py-2 text-sm font-medium ${
                  active ? "bg-foreground text-white" : "border border-line bg-surface"
                }`}
              >
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
