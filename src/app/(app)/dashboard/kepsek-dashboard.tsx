import Link from "next/link";
import type { SessionUser } from "@/lib/auth";
import { prisma, ROLE_LABEL } from "@/lib/prisma";
import { Badge, Card, DataTable, EmptyState, PageHeader, StatCard } from "@/components/ui";

function rata(rows: number[]) {
  return rows.length ? rows.reduce((a, b) => a + b, 0) / rows.length : 0;
}

export async function KepsekDashboard({ user }: { user: SessionUser }) {
  const [guruList, nilai, tahunAktif] = await Promise.all([
    prisma.user.findMany({
      where: { role: "GURU" },
      select: {
        id: true,
        name: true,
        email: true,
        nip: true,
        active: true,
        _count: { select: { nilaiDiberi: true } },
      },
      orderBy: { name: "asc" },
    }),
    prisma.nilai.findMany({ select: { tipe: true, nilai: true } }),
    prisma.tahunAjaran.findFirst({ where: { aktif: true } }),
  ]);

  const guruAktif = guruList.filter((g) => g.active).length;
  const rataSekolah = rata(nilai.map((n) => n.nilai));

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Selamat datang, ${user.name.split(",")[0]}`}
        desc={
          tahunAktif
            ? `Generate nilai & pantau data guru — TA ${tahunAktif.nama} (Semester ${tahunAktif.semester}) — ${ROLE_LABEL[user.role]}.`
            : `Generate nilai & pantau data guru — ${ROLE_LABEL[user.role]}.`
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Guru" value={guruList.length} accent="bg-sky-500" />
        <StatCard label="Guru Aktif" value={guruAktif} accent="bg-emerald-500" />
        <StatCard label="Total Nilai Tercatat" value={nilai.length} accent="bg-blue-500" />
        <StatCard label="Rata-rata Nilai" value={rataSekolah.toFixed(1)} accent="bg-amber-500" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card
            title="Data Guru"
            action={
              <Link href="/pengguna" className="text-xs font-semibold text-[#2563EB] hover:underline">
                Lihat semua &rarr;
              </Link>
            }
          >
            {guruList.length === 0 ? (
              <EmptyState message="Belum ada data guru." />
            ) : (
              <DataTable
                minWidth={460}
                caption="Daftar guru sekolah"
                head={
                  <>
                    <th scope="col" className="w-[36%]">Nama</th>
                    <th scope="col" className="w-[26%]">NIP</th>
                    <th scope="col" className="w-[18%] text-right">Nilai Diinput</th>
                    <th scope="col" className="w-[20%] text-right">Status</th>
                  </>
                }
              >
                {guruList.slice(0, 8).map((g) => (
                  <tr key={g.id} className="transition hover:bg-slate-50">
                    <td className="truncate font-medium text-slate-800">
                      {g.name}
                      <p className="truncate text-xs font-normal text-slate-400">{g.email}</p>
                    </td>
                    <td className="text-xs tabular-nums text-slate-600">{g.nip ?? "-"}</td>
                    <td className="text-right tabular-nums text-slate-700">{g._count.nilaiDiberi}</td>
                    <td className="text-right">
                      <Badge tone={g.active ? "green" : "red"}>
                        {g.active ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </DataTable>
            )}
          </Card>
        </div>

        <Card title="Akses Cepat">
          <p className="text-xs text-slate-500">
            Anda dapat meng-generate rekap nilai siswa, mengunduh data siswa/guru, dan melihat data guru.
          </p>
          <div className="mt-4 flex flex-col gap-2">
            <Link
              href="/nilai"
              className="rounded-lg bg-[#172B4D] px-4 py-2.5 text-center text-sm font-medium text-white transition hover:bg-[#243B5A]"
            >
              Generate Nilai
            </Link>
            <Link
              href="/unduh-data"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-center text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Unduh Data
            </Link>
            <Link
              href="/pengguna"
              className="rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-center text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Lihat Data Guru
            </Link>
          </div>
        </Card>
      </div>
    </div>
  );
}
