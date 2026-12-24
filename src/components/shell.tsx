"use client";

import Link from "next/link";
import { useLocale } from "@/lib/i18n/locale";
import { LogoMark } from "./site/logo";

export function LocaleToggle() {
  const { locale, setLocale, t } = useLocale();
  return (
    <button
      type="button"
      onClick={() => setLocale(locale === "zh" ? "en" : "zh")}
      className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm font-medium text-foreground shadow-sm"
      aria-label={locale === "zh" ? "Switch to English" : "切换到中文"}
    >
      {t.switchTo}
    </button>
  );
}

export function DemoBadge() {
  const { t } = useLocale();
  return (
    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">
      {t.demoBadge}
    </span>
  );
}

/** Mobile-first page frame shared by customer-facing pages. */
export function PageFrame({
  accent,
  backHref,
  onBack,
  children,
}: {
  accent?: string;
  backHref?: string;
  onBack?: () => void;
  children: React.ReactNode;
}) {
  const { t } = useLocale();
  return (
    <div
      className="mx-auto flex min-h-dvh w-full max-w-md flex-col px-4 pb-10 pt-4"
      style={accent ? ({ "--accent": accent } as React.CSSProperties) : undefined}
    >
      <header className="mb-4 flex min-h-9 items-center justify-between">
        {onBack ? (
          <button type="button" onClick={onBack} className="py-1 text-sm text-muted">
            ← {t.back}
          </button>
        ) : backHref ? (
          <Link href={backHref} className="py-1 text-sm text-muted">
            ← {t.back}
          </Link>
        ) : (
          <span />
        )}
        <LocaleToggle />
      </header>
      <main className="flex flex-1 flex-col">{children}</main>
      <footer className="mt-10 flex items-center justify-center gap-1.5 text-xs text-muted">
        <LogoMark className="h-4 w-auto" />
        {t.poweredBy}
      </footer>
    </div>
  );
}
