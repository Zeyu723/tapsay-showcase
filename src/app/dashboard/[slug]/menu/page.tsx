import { MenuEditor } from "@/components/dashboard/menu-editor";
import { canEdit, requireMerchant } from "@/lib/dashboard/access";

export default async function MenuPage({ params }: PageProps<"/dashboard/[slug]/menu">) {
  const { slug } = await params;
  const { merchant, role } = await requireMerchant(slug);
  return (
    <MenuEditor slug={slug} readOnly={!canEdit(role)} businessType={merchant.businessType} dishes={merchant.dishes} highlights={merchant.highlights} />
  );
}

// Reads the login session on every request (see dashboard/layout.tsx).
export const instant = false;
