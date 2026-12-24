"use client";

import { useEffect } from "react";
import { PageFrame } from "@/components/shell";
import { LogoMark } from "@/components/site/logo";
import { useLocale } from "@/lib/i18n/locale";

/** Shown when a page throws, instead of the bare browser error. */
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const { t } = useLocale();
  useEffect(() => {
    // Only the error type goes to the log, never what a customer typed.
    console.error("[page] render failed", error instanceof Error ? error.name : typeof error);
  }, [error]);

  return (
    <PageFrame>
      <div className="mt-16 text-center">
        <LogoMark className="mx-auto mb-5 h-12 w-auto" />
        <h1 className="text-2xl font-bold">{t.errorPageTitle}</h1>
        <p className="mt-3 text-muted">{t.errorPageBody}</p>
        <button type="button" onClick={() => retry()} className="iris mt-6 rounded-2xl px-6 py-3 font-semibold text-white shadow-sm">
          {t.retry}
        </button>
      </div>
    </PageFrame>
  );
}
