import { AsesmenDetailView } from "@/components/asesmen-detail-view";

export default async function KuisDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ulang?: string }>;
}) {
  const [{ id }, { ulang }] = await Promise.all([params, searchParams]);
  return <AsesmenDetailView id={id} backHref="/kuis" ulang={ulang === "1"} />;
}
