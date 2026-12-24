import { PhotoManager } from "@/components/dashboard/photo-manager";
import { canEdit, requireMerchant } from "@/lib/dashboard/access";

export default async function PhotosPage({ params }: PageProps<"/dashboard/[slug]/photos">) {
  const { slug } = await params;
  const { merchant, role } = await requireMerchant(slug);
  return <PhotoManager slug={slug} photos={merchant.photos} readOnly={!canEdit(role)} />;
}

// Reads the login session on every request (see dashboard/layout.tsx).
export const instant = false;
