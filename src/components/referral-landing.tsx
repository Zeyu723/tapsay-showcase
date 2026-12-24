"use client";

import { useEffect } from "react";
import type { PublicMerchant } from "@/lib/merchants";
import { businessWording } from "@/lib/merchants/business";
import { track } from "@/lib/track";
import { useLocale } from "@/lib/i18n/locale";
import { MerchantHeader } from "./merchant-home";
import { PageFrame } from "./shell";

export function ReferralLanding({ merchant }: { merchant: PublicMerchant }) {
  const { t, locale } = useLocale();
  useEffect(() => {
    track("referral_view", { slug: merchant.slug });
  }, [merchant.slug]);
  return (
    <PageFrame accent={merchant.accent}>
      <p className="mb-3 text-sm font-semibold text-accent">👋 {t.referralTitle}</p>
      <MerchantHeader merchant={merchant} />
      <p className="mt-5 text-muted">{businessWording[merchant.businessType].customer[locale].referralBody}</p>

      <ul className="mt-4 flex flex-wrap gap-2">
        {merchant.dishes.slice(0, 5).map((d) => (
          <li key={d.id} className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm">
            {d.label[locale]}
          </li>
        ))}
      </ul>

      {merchant.google.cid && (
      <a
        href={`https://maps.google.com/?cid=${merchant.google.cid}`}
        onClick={() => track("merchant_link_click", { slug: merchant.slug })}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 block rounded-2xl bg-accent px-5 py-4 text-center text-lg font-bold text-white shadow-md"
      >
        📍 {t.viewOnMaps}
      </a>
      )}

      {merchant.isDemo && <p className="mt-6 text-center text-xs text-muted">{t.demoNote}</p>}
    </PageFrame>
  );
}
