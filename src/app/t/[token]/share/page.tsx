import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Unavailable } from "@/components/merchant-home";
import { PageSkeleton } from "@/components/page-skeleton";
import { ShareFlow } from "@/components/share-flow";
import { listTagTokens, resolveTag, toPublicMerchant } from "@/lib/merchants";

export async function generateStaticParams() {
  return (await listTagTokens()).map((token) => ({ token }));
}

export default function SharePage({ params }: PageProps<"/t/[token]/share">) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ShareContent params={params} />
    </Suspense>
  );
}

async function ShareContent({ params }: Pick<PageProps<"/t/[token]/share">, "params">) {
  const { token } = await params;
  const result = await resolveTag(token);
  if (!result.ok) {
    if (result.reason === "paused") return <Unavailable paused />;
    notFound();
  }
  return <ShareFlow merchant={toPublicMerchant(result.merchant)} token={token} />;
}
