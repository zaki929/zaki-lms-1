import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui";
import { DeleteForm } from "@/components/forms";
import { deleteAsesmen } from "@/app/actions";
import { BuatAsesmenForm } from "./buat-asesmen-form";

function fmt(d: Date) {
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}

export default async function AsesmenPage() {
  const user = await getSession();
  if (!user) return null;
  requireRole(user.role, ["ADMIN", "GURU", "SISWA"]);

  const isSiswa = user.role === "SISWA";
  const isGuru = user.role === "GURU";
  const canCreate = user.role === "GURU" || user.role === "ADMIN";

  const [asesmenList, kelasList, mapelList] = await Promise.all([
    prisma.asesmen.findMany({
      where: isSiswa
        ? { kelas: { siswa: { some: { id: user.id } } } }
        : isGuru
          ? { guruId: user.id }
          : {},
      include: {
        mapel: { select: { nama: true } },
        kelas: { select: { nama: true } },
        guru: { select: { name: true } },
        _count: { select: { soal: true, jawaban: true } },
        jawaban: isSiswa ? { where: { siswaId: user.id } } : false,
      },
      orderBy: { dibuatPada: "desc" },
    }),
    canCreate
      ? prisma.kelas.findMany({
          where: isGuru ? { guruId: user.id } : {},
          select: { id: true, nama: true },
          orderBy: { nama: "asc" },
        })
      : Promise.resolve([]),
    canCreate
      ? prisma.mapel.findMany({
          select: { id: true, nama: true },
          orderBy: { nama: "asc" },
        })
      : Promise.resolve([]),
  ]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Asesmen (Kuis & Ujian)"
        desc={
          isSiswa
            ? "Kerjakan kuis dan ujian online untuk kelas Anda."
            : "Buat kuis atau ujian pilihan ganda & esai serta pantau hasil siswa."
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className={canCreate ? "space-y-4 lg:col-span-2" : "space-y-4 lg:col-span-3"}>
          {asesmenList.length === 0 ? (
            <EmptyState message="Belum ada kuis atau ujian." />
          ) : (
            asesmenList.map((a) => {
              const mySub = isSiswa && Array.isArray(a.jawaban) ? a.jawaban[0] : null;
              const bisaHapus = user.role === "ADMIN" || a.guruId === user.id;
              return (
                <Card key={a.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-slate-800">{a.judul}</h3>
                        <Badge tone={a.jenis === "UJIAN" ? "red" : "blue"}>{a.jenis}</Badge>
                        {mySub && (
                          <Badge tone={mySub.status === "selesai" ? "green" : "amber"}>
                            {mySub.status === "selesai"
                              ? `Nilai: ${mySub.nilaiTotal}`
                              : "Menunggu Penilaian"}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {a.kelas.nama} &bull; {a.mapel.nama} &bull; {a._count.soal} soal &bull;{" "}
                        {a.durasiMenit} menit &bull; {fmt(a.dibuatPada)}
                      </p>
                      {a.deskripsi && <p className="pt-1 text-sm text-slate-600">{a.deskripsi}</p>}
                      {!isSiswa && (
                        <p className="text-xs font-medium text-slate-500">
                          {a._count.jawaban} siswa sudah mengerjakan
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/asesmen/${a.id}`}
                        className="rounded-md bg-[#172B4D] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#243B5A]"
                      >
                        {isSiswa ? (mySub ? "Lihat Hasil" : "Kerjakan") : "Detail & Nilai"}
                      </Link>
                      {bisaHapus && (
                        <DeleteForm
                          action={deleteAsesmen}
                          id={a.id}
                          confirm={`Hapus ${a.jenis.toLowerCase()} "${a.judul}"?`}
                        />
                      )}
                    </div>
                  </div>
                </Card>
              );
            })
          )}
        </div>

        {canCreate && (
          <div>
            <BuatAsesmenForm mapelList={mapelList} kelasList={kelasList} />
          </div>
        )}
      </div>
    </div>
  );
}
