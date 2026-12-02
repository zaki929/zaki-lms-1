import { AsesmenDetailView } from "@/components/asesmen-detail-view";

export default async function AsesmenDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ ulang?: string }>;
}) {
  const [{ id }, { ulang }] = await Promise.all([params, searchParams]);
  return <AsesmenDetailView id={id} backHref="/asesmen" ulang={ulang === "1"} />;
}
