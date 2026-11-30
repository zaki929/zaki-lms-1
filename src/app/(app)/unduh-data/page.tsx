import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { PageHeader } from "@/components/ui";
import { UnduhDataPanel } from "./unduh-data-panel";

export default async function UnduhDataPage() {
  const user = await getSession();
  if (!user) return null;
  requireRole(user.role, ["ADMIN", "KEPSEK", "KURIKULUM"]);

  const [siswaRaw, guruRaw, kelasRaw] = await Promise.all([
    prisma.user.findMany({
      where: { role: "SISWA" },
      include: { kelasDiikuti: { select: { nama: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.user.findMany({
      where: { role: "GURU" },
      include: { kelasDiajar: { select: { nama: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.kelas.findMany({
      select: { nama: true },
      orderBy: { nama: "asc" },
    }),
  ]);

  const siswa = siswaRaw.map((s) => ({
    id: s.id,
    name: s.name,
    email: s.email,
    nis: s.nis,
    phone: s.phone,
    gender: s.gender,
    active: s.active,
    kelas: s.kelasDiikuti.map((k) => k.nama),
  }));

  const guru = guruRaw.map((g) => ({
    id: g.id,
    name: g.name,
    email: g.email,
    nip: g.nip,
    phone: g.phone,
    gender: g.gender,
    active: g.active,
    kelas: g.kelasDiajar.map((k) => k.nama),
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Unduh Data"
        desc="Ekspor data siswa atau guru ke file CSV untuk keseluruhan atau per kelas."
      />
      <UnduhDataPanel
        siswa={siswa}
        guru={guru}
        kelasList={kelasRaw.map((k) => k.nama)}
      />
    </div>
  );
}
