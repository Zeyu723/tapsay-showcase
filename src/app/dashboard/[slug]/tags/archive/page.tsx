import { TagArchive } from "@/components/dashboard/tag-archive";
import { canEdit, requireMerchant } from "@/lib/dashboard/access";
import type { TagRow } from "@/lib/merchants/schema";

export default async function TagArchivePage({ params }: PageProps<"/dashboard/[slug]/tags/archive">) {
  const { slug } = await params;
  const { db, row, role } = await requireMerchant(slug);
  const { data } = await db
    .from("tags")
    .select("id, merchant_id, token, label, status, archived_at")
    .eq("merchant_id", row.id)
    .not("archived_at", "is", null)
    .order("archived_at", { ascending: false });
  const tags = ((data ?? []) as TagRow[]).map((t) => ({ id: t.id, token: t.token, label: t.label }));
  return <TagArchive slug={slug} tags={tags} readOnly={!canEdit(role)} />;
}

// Reads the login session on every request (see dashboard/layout.tsx).
export const instant = false;
