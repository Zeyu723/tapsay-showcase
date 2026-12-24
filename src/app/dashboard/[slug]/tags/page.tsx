import { TagManager } from "@/components/dashboard/tag-manager";
import { canEdit, requireMerchant } from "@/lib/dashboard/access";
import type { TagRow } from "@/lib/merchants/schema";

export default async function TagsPage({ params }: PageProps<"/dashboard/[slug]/tags">) {
  const { slug } = await params;
  const { db, row, role } = await requireMerchant(slug);
  const { data } = await db
    .from("tags")
    .select("id, merchant_id, token, label, status, created_at, archived_at")
    .eq("merchant_id", row.id)
    .order("created_at", { ascending: true });
  const rows = (data ?? []) as TagRow[];
  const tags = rows
    .filter((t) => !t.archived_at)
    .map((t) => ({ id: t.id, token: t.token, label: t.label, status: t.status }));
  return <TagManager slug={slug} tags={tags} archivedCount={rows.length - tags.length} readOnly={!canEdit(role)} />;
}

// Reads the login session on every request (see dashboard/layout.tsx).
export const instant = false;
