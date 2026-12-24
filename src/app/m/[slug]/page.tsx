import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/page-skeleton";
import { ReferralLanding } from "@/components/referral-landing";
import { getMerchantBySlug, listMerchantSlugs, toPublicMerchant } from "@/lib/merchants";

export async function generateStaticParams() {
  return (await listMerchantSlugs()).map((slug) => ({ slug }));
}

/** Where friends land from a shared link. Shows only owner-approved public info. */
export default function MerchantPublicPage({ params }: PageProps<"/m/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <MerchantContent params={params} />
    </Suspense>
  );
}

async function MerchantContent({ params }: Pick<PageProps<"/m/[slug]">, "params">) {
  const { slug } = await params;
  const merchant = await getMerchantBySlug(slug);
  if (!merchant) notFound();
  return <ReferralLanding merchant={toPublicMerchant(merchant)} />;
}
