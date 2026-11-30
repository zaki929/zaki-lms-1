import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui";
import {
  KerjakanAsesmenForm,
  NilaiEsaiForm,
  type JawabanItemView,
  type SoalView,
} from "./asesmen-detail-client";

export default async function AsesmenDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getSession();
  if (!user) return null;
  requireRole(user.role, ["ADMIN", "GURU", "SISWA"]);

  const { id } = await params;
  const asesmen = await prisma.asesmen.findUnique({
    where: { id },
    include: {
      mapel: { select: { nama: true } },
      kelas: { select: { nama: true, siswa: { select: { id: true } } } },
      guru: { select: { name: true } },
      soal: { orderBy: { urutan: "asc" } },
      jawaban: {
        include: { siswa: { select: { id: true, name: true, nis: true } } },
        orderBy: { submitPada: "desc" },
      },
    },
  });

  if (!asesmen) notFound();

  const isSiswa = user.role === "SISWA";
  if (isSiswa && !asesmen.kelas.siswa.some((s) => s.id === user.id)) {
    notFound();
  }
  if (user.role === "GURU" && asesmen.guruId !== user.id) {
    notFound();
  }

  const soalView: SoalView[] = asesmen.soal.map((s) => {
    let pilihan: string[] = [];
    try {
      const parsed = JSON.parse(s.pilihan);
      if (Array.isArray(parsed)) pilihan = parsed;
    } catch {
      pilihan = [];
    }
    return {
      id: s.id,
      urutan: s.urutan,
      tipe: s.tipe,
      pertanyaan: s.pertanyaan,
      pilihan,
      jawabanBenar: isSiswa ? null : s.jawabanBenar,
      poin: s.poin,
    };
  });

  const mySub = isSiswa ? asesmen.jawaban.find((j) => j.siswaId === user.id) : null;
  const parseItems = (raw: string): JawabanItemView[] => {
    try {
      const p = JSON.parse(raw);
      return Array.isArray(p) ? p : [];
    } catch {
      return [];
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <PageHeader
          title={asesmen.judul}
          desc={`${asesmen.jenis} • ${asesmen.kelas.nama} • ${asesmen.mapel.nama} • ${asesmen.durasiMenit} menit`}
        />
        <Link
          href="/asesmen"
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          &larr; Kembali
        </Link>
      </div>

      {isSiswa ? (
        mySub ? (
          <Card title="Hasil Pengerjaan Anda">
            <div className="flex flex-wrap items-center gap-3 pb-3">
              <Badge tone={mySub.status === "selesai" ? "green" : "amber"}>
                {mySub.status === "selesai" ? "Selesai" : "Menunggu Penilaian Esai"}
              </Badge>
              <span className="text-sm font-semibold text-slate-800">
                Total Nilai: {mySub.nilaiTotal}
              </span>
            </div>
            <ul className="divide-y divide-slate-100 text-sm">
              {parseItems(mySub.jawaban).map((it) => {
                const q = soalView.find((s) => s.id === it.soalId);
                return (
                  <li key={it.soalId} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800">
                        {q ? `${q.urutan}. ${q.pertanyaan}` : "Soal"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {it.tipe === "pg"
                          ? `Jawaban: ${
                              it.jawabanPg !== null && q?.pilihan[it.jawabanPg]
                                ? q.pilihan[it.jawabanPg]
                                : "-"
                            }`
                          : `Jawaban: ${it.jawabanEsai || "-"}`}
                      </p>
                    </div>
                    <Badge tone={it.poinDiperoleh > 0 ? "green" : "slate"}>
                      {it.poinDiperoleh} poin
                    </Badge>
                  </li>
                );
              })}
            </ul>
          </Card>
        ) : (
          <KerjakanAsesmenForm asesmenId={asesmen.id} soal={soalView} />
        )
      ) : (
        <div className="space-y-4">
          <Card title={`Pengumpulan Siswa (${asesmen.jawaban.length})`}>
            {asesmen.jawaban.length === 0 ? (
              <EmptyState message="Belum ada siswa yang mengerjakan asesmen ini." />
            ) : (
              <div className="space-y-4">
                {asesmen.jawaban.map((j) => {
                  const items = parseItems(j.jawaban);
                  return (
                    <div key={j.id} className="rounded-lg border border-slate-200 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-800">{j.siswa.name}</p>
                          <p className="text-xs text-slate-500">NIS {j.siswa.nis ?? "-"}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge tone={j.status === "selesai" ? "green" : "amber"}>
                            {j.status === "selesai" ? "Selesai" : "Menunggu Penilaian"}
                          </Badge>
                          <span className="text-sm font-bold text-slate-800">
                            Nilai: {j.nilaiTotal}
                          </span>
                        </div>
                      </div>
                      <NilaiEsaiForm jawabanId={j.id} soal={soalView} items={items} />
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      )}
    </div>
  );
}
