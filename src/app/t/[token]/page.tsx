import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MerchantHome, Unavailable } from "@/components/merchant-home";
import { PageSkeleton } from "@/components/page-skeleton";
import { listTagTokens, resolveTag, toPublicMerchant } from "@/lib/merchants";

// Tag tokens are resolved at request time (database, or the demo config file
// when no database is configured). Known active tokens are prerendered; new
// ones render on first visit and are cached until a dashboard change.
export async function generateStaticParams() {
  return (await listTagTokens()).map((token) => ({ token }));
}

export default function TagPage({ params }: PageProps<"/t/[token]">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <TagContent params={params} />
    </Suspense>
  );
}

async function TagContent({ params }: Pick<PageProps<"/t/[token]">, "params">) {
  const { token } = await params;
  const result = await resolveTag(token);
  if (!result.ok) {
    if (result.reason === "paused") return <Unavailable paused />;
    notFound();
  }
  return <MerchantHome merchant={toPublicMerchant(result.merchant)} token={token} />;
}
