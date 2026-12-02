import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { Badge, Card, EmptyState, PageHeader, StatCard } from "@/components/ui";
import { DeleteForm } from "@/components/forms";
import { deleteAsesmen } from "@/app/actions";
import { BuatAsesmenForm } from "@/app/(app)/asesmen/buat-asesmen-form";

function fmt(d: Date) {
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}

type FilterKey = "semua" | "belum" | "selesai" | "latihan";

export async function AsesmenListView({
  mode,
  filter = "semua",
}: {
  mode: "kuis" | "asesmen";
  filter?: string;
}) {
  const user = await getSession();
  if (!user) return null;
  requireRole(user.role, ["ADMIN", "GURU", "SISWA"]);

  const isSiswa = user.role === "SISWA";
  const isGuru = user.role === "GURU";
  const canCreate = user.role === "GURU" || user.role === "ADMIN";
  const isKuisMode = mode === "kuis";
  const basePath = isKuisMode ? "/kuis" : "/asesmen";

  const roleWhere = isSiswa
    ? { kelas: { siswa: { some: { id: user.id } } } }
    : isGuru
      ? { guruId: user.id }
      : {};

  const whereClause = isKuisMode ? { ...roleWhere, jenis: "KUIS" } : roleWhere;

  const [asesmenList, kelasList, mapelList] = await Promise.all([
    prisma.asesmen.findMany({
      where: whereClause,
      include: {
        mapel: { select: { nama: true } },
        kelas: { select: { nama: true } },
        guru: { select: { name: true } },
        soal: { select: { poin: true } },
        _count: { select: { soal: true, jawaban: true } },
        jawaban: isSiswa
          ? { where: { siswaId: user.id }, orderBy: { percobaan: "desc" } }
          : { select: { nilaiTotal: true, status: true } },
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

  const activeFilter: FilterKey =
    filter === "belum" || filter === "selesai" || filter === "latihan"
      ? filter
      : "semua";

  const enriched = asesmenList.map((a) => {
    const subs = isSiswa && Array.isArray(a.jawaban) ? a.jawaban : [];
    const latestSub = subs[0] ?? null;
    const totalMaks = a.soal.reduce((acc, s) => acc + s.poin, 0);
    const skorTerbaik = subs.reduce(
      (max, s) => (s.nilaiTotal > max ? s.nilaiTotal : max),
      0
    );
    const nilai100 =
      latestSub && totalMaks > 0
        ? Math.min(100, Math.round(((a.isLatihan ? skorTerbaik : latestSub.nilaiTotal) / totalMaks) * 1000) / 10)
        : 0;
    return { a, subs, latestSub, totalMaks, skorTerbaik, nilai100 };
  });

  const filtered = isSiswa
    ? enriched.filter(({ a, latestSub }) => {
        if (activeFilter === "belum") return !latestSub;
        if (activeFilter === "selesai") return Boolean(latestSub);
        if (activeFilter === "latihan") return a.isLatihan;
        return true;
      })
    : enriched;

  const totalItem = enriched.length;
  const sudahCount = enriched.filter((x) => Boolean(x.latestSub)).length;
  const belumCount = totalItem - sudahCount;
  const selesaiBernilai = enriched.filter(
    (x) => x.latestSub && x.latestSub.status === "selesai"
  );
  const rataNilai =
    selesaiBernilai.length > 0
      ? (
          selesaiBernilai.reduce((acc, x) => acc + x.nilai100, 0) /
          selesaiBernilai.length
        ).toFixed(1)
      : "0";

  const filterTabs: { key: FilterKey; label: string }[] = [
    { key: "semua", label: `Semua (${totalItem})` },
    { key: "belum", label: `Belum Dikerjakan (${belumCount})` },
    { key: "selesai", label: `Sudah Selesai (${sudahCount})` },
    { key: "latihan", label: `Mode Latihan (${enriched.filter((x) => x.a.isLatihan).length})` },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title={isKuisMode ? "Kuis Siswa" : "Asesmen (Kuis & Ujian)"}
        desc={
          isKuisMode
            ? isSiswa
              ? "Kerjakan kuis interaktif, lihat pembahasan, dan pantau skor Anda."
              : "Buat kuis pilihan ganda & esai, aktifkan mode latihan, dan pantau hasil siswa."
            : isSiswa
              ? "Kerjakan kuis dan ujian online untuk kelas Anda."
              : "Buat kuis atau ujian pilihan ganda & esai serta pantau hasil siswa."
        }
      />

      {isSiswa && (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            label={isKuisMode ? "Total Kuis" : "Total Asesmen"}
            value={totalItem}
            accent="bg-[#172B4D]"
          />
          <StatCard label="Belum Dikerjakan" value={belumCount} accent="bg-amber-500" />
          <StatCard label="Sudah Dikerjakan" value={sudahCount} accent="bg-emerald-500" />
          <StatCard label="Rata-rata Skor" value={rataNilai} accent="bg-sky-500" hint="skala 100" />
        </div>
      )}

      {isSiswa && (
        <div className="flex flex-wrap gap-2">
          {filterTabs.map((tab) => {
            const active = activeFilter === tab.key;
            const href = tab.key === "semua" ? basePath : `${basePath}?filter=${tab.key}`;
            return (
              <Link
                key={tab.key}
                href={href}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? "bg-[#172B4D] text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {tab.label}
              </Link>
            );
          })}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className={canCreate ? "space-y-4 lg:col-span-2" : "space-y-4 lg:col-span-3"}>
          {filtered.length === 0 ? (
            <EmptyState
              message={
                isKuisMode
                  ? "Belum ada kuis pada kategori ini."
                  : "Belum ada kuis atau ujian."
              }
            />
          ) : (
            filtered.map(({ a, subs, latestSub, totalMaks, skorTerbaik, nilai100 }) => {
              const bisaHapus = user.role === "ADMIN" || a.guruId === user.id;
              return (
                <Card key={a.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-slate-800">{a.judul}</h3>
                        <Badge tone={a.jenis === "UJIAN" ? "red" : "blue"}>{a.jenis}</Badge>
                        {a.isLatihan && <Badge tone="green">Latihan</Badge>}
                        {a.tampilkanPembahasan && <Badge tone="slate">Pembahasan</Badge>}
                        {latestSub && (
                          <Badge tone={latestSub.status === "selesai" ? "green" : "amber"}>
                            {latestSub.status === "selesai"
                              ? a.isLatihan
                                ? `Terbaik: ${skorTerbaik}/${totalMaks} (${nilai100})`
                                : `Nilai: ${nilai100} (${latestSub.nilaiTotal}/${totalMaks})`
                              : "Menunggu Penilaian"}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {a.kelas.nama} &bull; {a.mapel.nama} &bull; {a._count.soal} soal &bull;{" "}
                        {a.durasiMenit} menit &bull; {fmt(a.dibuatPada)}
                      </p>
                      {a.deskripsi && <p className="pt-0.5 text-sm text-slate-600">{a.deskripsi}</p>}
                      {isSiswa && a.isLatihan && subs.length > 0 && (
                        <p className="text-xs font-medium text-emerald-700">
                          Sudah dikerjakan {subs.length} kali
                        </p>
                      )}
                      {!isSiswa && (() => {
                        const allSubs = Array.isArray(a.jawaban) ? a.jawaban : [];
                        const menunggu = allSubs.filter((j) => j.status === "menunggu_penilaian").length;
                        const selesai = allSubs.filter((j) => j.status === "selesai");
                        const rata =
                          selesai.length > 0 && totalMaks > 0
                            ? (
                                selesai.reduce(
                                  (acc, j) => acc + Math.min(100, (j.nilaiTotal / totalMaks) * 100),
                                  0
                                ) / selesai.length
                              ).toFixed(1)
                            : null;
                        return (
                          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                            <span className="font-medium">
                              {a._count.jawaban} pengumpulan siswa
                            </span>
                            {rata !== null && (
                              <span>&bull; Rata-rata nilai: <strong>{rata}</strong></span>
                            )}
                            {menunggu > 0 && (
                              <Badge tone="amber">{menunggu} perlu nilai esai</Badge>
                            )}
                            {a.sinkronNilai && (
                              <Badge tone="blue">Sinkron Penilaian</Badge>
                            )}
                          </div>
                        );
                      })()}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {isSiswa && a.isLatihan && latestSub && (
                        <Link
                          href={`${basePath}/${a.id}?ulang=1`}
                          className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                        >
                          Latihan Lagi
                        </Link>
                      )}
                      <Link
                        href={`${basePath}/${a.id}`}
                        className="rounded-md bg-[#172B4D] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#243B5A]"
                      >
                        {isSiswa
                          ? latestSub
                            ? a.tampilkanPembahasan
                              ? "Hasil & Pembahasan"
                              : "Lihat Hasil"
                            : isKuisMode
                              ? "Kerjakan Kuis"
                              : "Kerjakan"
                          : "Detail & Nilai"}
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
            <BuatAsesmenForm
              mapelList={mapelList}
              kelasList={kelasList}
              defaultJenis={isKuisMode ? "KUIS" : "UJIAN"}
              lockJenis={isKuisMode}
              title={isKuisMode ? "Buat Kuis Baru" : "Buat Kuis / Ujian Baru"}
            />
          </div>
        )}
      </div>
    </div>
  );
}
