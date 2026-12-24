import Link from "next/link";
import { LogoMark } from "@/components/site/logo";

/** Centred white card on the brand background, for login and password pages. */
export function AuthCard({ title, intro, children }: { title: string; intro?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="site-mesh" aria-hidden />
      <div className="w-full max-w-sm rounded-3xl border border-line bg-surface p-6 shadow-[0_18px_50px_-22px_rgb(90_40_110/0.25)]">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-bold">
          <LogoMark className="h-7 w-auto" />
          TapSay
        </Link>
        <h1 className="mt-5 text-2xl font-bold">{title}</h1>
        {intro && <div className="mt-2 text-sm text-muted">{intro}</div>}
        {children}
      </div>
    </div>
  );
}
