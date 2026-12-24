import { ProfileForm } from "@/components/dashboard/profile-form";
import { canEdit, requireMerchant } from "@/lib/dashboard/access";

export default async function ProfilePage({ params }: PageProps<"/dashboard/[slug]/profile">) {
  const { slug } = await params;
  const { row, role } = await requireMerchant(slug);
  return (
    <ProfileForm
      slug={slug}
      readOnly={!canEdit(role)}
      values={{
        business_type: row.business_type,
        name_zh: row.name_zh,
        name_en: row.name_en,
        cuisine_zh: row.cuisine_zh,
        cuisine_en: row.cuisine_en,
        tagline_zh: row.tagline_zh,
        tagline_en: row.tagline_en,
        address: row.address,
        accent: row.accent,
        google_cid: row.google_cid ?? "",
        google_place_id: row.google_place_id ?? "",
        hashtags_zh: row.hashtags_zh,
        hashtags_en: row.hashtags_en,
        status: row.status,
      }}
    />
  );
}

// Reads the login session on every request (see dashboard/layout.tsx).
export const instant = false;
