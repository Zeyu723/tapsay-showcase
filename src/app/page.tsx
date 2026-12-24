import { SiteHome } from "@/components/site/site-home";
import { listDemoEntries } from "@/lib/merchants";

export default function Home() {
  const demos = listDemoEntries().map(({ merchant, token }) => ({
    token,
    name: merchant.name,
    category: merchant.cuisine,
    accent: merchant.accent,
  }));
  return <SiteHome demos={demos} />;
}
