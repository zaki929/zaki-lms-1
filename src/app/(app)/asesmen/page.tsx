import { AsesmenListView } from "@/components/asesmen-list-view";

export default async function AsesmenPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string }>;
}) {
  const { filter } = await searchParams;
  return <AsesmenListView mode="asesmen" filter={filter} />;
}
