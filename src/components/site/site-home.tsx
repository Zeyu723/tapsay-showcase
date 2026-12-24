"use client";

import Link from "next/link";
import { LocaleToggle } from "@/components/shell";
import { useLocale } from "@/lib/i18n/locale";
import type { Localized } from "@/lib/merchants/types";
import { siteCopy } from "./copy";
import { LogoMark } from "./logo";

type Demo = { token: string; name: Localized; category: Localized; accent: string };

function Section({ title, items }: { title: string; items: { title: string; body: string }[] }) {
  return (
    <section className="mt-16">
      <h2 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h2>
      <ul className="mt-6 grid gap-4 md:grid-cols-3">
        {items.map((item) => (
          <li key={item.title} className="glass rounded-3xl p-6">
            <h3 className="text-lg font-bold">{item.title}</h3>
            <p className="mt-2 leading-relaxed text-[#404040]">{item.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SiteHome({ demos }: { demos: Demo[] }) {
  const { locale, pick } = useLocale();
  const c = siteCopy[locale];
  return (
    <div className="relative mx-auto max-w-5xl overflow-x-clip px-4 pb-10 pt-4">
      <div className="site-mesh" aria-hidden />
      <header className="flex items-center justify-between">
        <span className="flex items-center gap-2 font-extrabold">
          <LogoMark className="h-8 w-9" />
          TapSay
        </span>
        <div className="flex items-center gap-3">
          <Link href="/login" className="text-sm font-medium underline underline-offset-4">
            {c.login}
          </Link>
          <LocaleToggle />
        </div>
      </header>
      <main>
        <section className="pt-14">
          <h1 className="whitespace-pre-line text-6xl font-black leading-[1.02] tracking-tight sm:text-7xl">{c.title}</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-[#404040]">{c.sub}</p>
          <h2 className="mt-10 font-bold">{c.demos}</h2>
          <p className="text-sm text-muted">{c.demosNote}</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {demos.map((d) => (
              <li key={d.token}>
                <Link
                  href={`/t/${d.token}`}
                  className="glass block rounded-2xl border-l-4 p-4"
                  style={{ borderLeftColor: d.accent }}
                >
                  <span className="block font-semibold">{pick(d.name)}</span>
                  <span className="text-sm text-muted">{pick(d.category)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <Section title={c.how} items={c.steps} />
        <Section title={c.engineering} items={c.points} />
      </main>
      <footer className="mt-16 text-sm text-muted">{c.footer}</footer>
    </div>
  );
}
