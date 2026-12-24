"use client";

import Link from "next/link";
import { useEffect } from "react";
import { businessWording } from "@/lib/merchants/business";
import { track } from "@/lib/track";
import type { PublicMerchant } from "@/lib/merchants";
import { useLocale } from "@/lib/i18n/locale";
import { PhotoCarousel } from "./photo-carousel";
import { LogoMark } from "./site/logo";
import { DemoBadge, PageFrame } from "./shell";

export function MerchantHeader({ merchant }: { merchant: PublicMerchant }) {
  const { pick, locale } = useLocale();
  const other = locale === "zh" ? merchant.name.en : merchant.name.zh;
  return (
    <section className="rounded-3xl bg-accent px-5 pb-6 pt-6 text-white shadow-md">
      <div className="flex gap-4">
        <div className="min-w-0 flex-1 pt-1">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <span className="text-xs uppercase tracking-wider text-white/80">{pick(merchant.cuisine)}</span>
            {merchant.isDemo && <DemoBadge />}
          </div>
          <h1 className="text-[clamp(1.5rem,7vw,1.875rem)] font-bold leading-tight">{pick(merchant.name)}</h1>
          {other !== pick(merchant.name) && <p className="mt-1 text-sm text-white/80">{other}</p>}
        </div>
        <PhotoCarousel photos={merchant.photos} className="aspect-[4/3] w-[45%] shrink-0 self-start" />
      </div>
      <p className="mt-4 text-base text-white/95">{pick(merchant.tagline)}</p>
      <p className="mt-3 text-xs text-white/75">{merchant.address}</p>
    </section>
  );
}

export function MerchantHome({ merchant, token }: { merchant: PublicMerchant; token: string }) {
  const { t, locale } = useLocale();
  const w = businessWording[merchant.businessType].customer[locale];
  useEffect(() => {
    track("landing_view", { tagToken: token });
  }, [token]);
  return (
    <PageFrame accent={merchant.accent}>
      <MerchantHeader merchant={merchant} />

      <Link
        href={`/t/${token}/share`}
        className="mt-5 block rounded-3xl border-2 border-accent bg-surface px-5 py-5 shadow-sm active:scale-[0.99]"
      >
        <span className="flex items-center justify-between">
          <span className="text-xl font-bold text-accent">{w.shareCta}</span>
          <span aria-hidden className="text-2xl text-accent">→</span>
        </span>
        <span className="mt-1 block text-sm text-muted">{w.shareCtaSub}</span>
      </Link>

      {merchant.google.cid && (
      <a
        href={`https://maps.google.com/?cid=${merchant.google.cid}`}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track("merchant_link_click", { tagToken: token })}
        className="mt-4 text-center text-sm text-muted underline underline-offset-4"
      >
        {t.viewOnMaps}
      </a>
      )}

      {merchant.isDemo && <p className="mt-6 text-center text-xs text-muted">{t.demoNote}</p>}
    </PageFrame>
  );
}

export function Unavailable({ paused }: { paused: boolean }) {
  const { t } = useLocale();
  return (
    <PageFrame>
      <div className="mt-16 text-center">
        <LogoMark className="mx-auto mb-5 h-12 w-auto" />
        <h1 className="text-2xl font-bold">{t.unavailableTitle}</h1>
        <p className="mt-3 text-muted">{paused ? t.pausedBody : t.unavailableBody}</p>
      </div>
    </PageFrame>
  );
}
