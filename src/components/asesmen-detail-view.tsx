import Link from "next/link";
import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { PRED_TONE, predikat } from "@/lib/grading";
import { Badge, Card, EmptyState, PageHeader, StatCard } from "@/components/ui";
import {
  KerjakanAsesmenForm,
  NilaiEsaiForm,
  type JawabanItemView,
  type SoalView,
} from "@/app/(app)/asesmen/[id]/asesmen-detail-client";

function parseItems(raw: string): JawabanItemView[] {
  try {
    const p = JSON.parse(raw);
    return Array.isArray(p) ? p : [];
  } catch {
    return [];
  }
}

function fmtDateTime(d: Date) {
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export async function AsesmenDetailView({
  id,
  backHref,
  ulang = false,
}: {
  id: string;
  backHref: "/kuis" | "/asesmen";
  ulang?: boolean;
}) {
  const user = await getSession();
  if (!user) return null;
  requireRole(user.role, ["ADMIN", "GURU", "SISWA"]);

  const asesmen = await prisma.asesmen.findUnique({
    where: { id },
    include: {
      mapel: { select: { nama: true } },
      kelas: { select: { nama: true, siswa: { select: { id: true } } } },
      guru: { select: { name: true } },
      soal: { orderBy: { urutan: "asc" } },
      jawaban: {
        include: { siswa: { select: { id: true, name: true, nis: true } } },
        orderBy: [{ submitPada: "desc" }, { percobaan: "desc" }],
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

  const riwayatSiswa = isSiswa
    ? asesmen.jawaban
        .filter((j) => j.siswaId === user.id)
        .sort((a, b) => b.percobaan - a.percobaan)
    : [];
  const latestSub = riwayatSiswa[0] ?? null;
  const isAttempting = isSiswa && (!latestSub || (asesmen.isLatihan && ulang));
  const percobaanKe = (latestSub?.percobaan ?? 0) + 1;

  // Jangan kirim kunci jawaban & pembahasan ke client saat siswa masih mengerjakan.
  const revealKey =
    !isSiswa ||
    (!isAttempting &&
      latestSub?.status === "selesai" &&
      asesmen.tampilkanPembahasan);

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
      jawabanBenar: revealKey ? s.jawabanBenar : null,
      pembahasan: revealKey ? s.pembahasan : null,
      poin: s.poin,
    };
  });

  const totalPoinMaks = soalView.reduce((acc, s) => acc + s.poin, 0);
  const skorTerbaik = riwayatSiswa.reduce(
    (max, r) => (r.nilaiTotal > max ? r.nilaiTotal : max),
    0
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageHeader
          title={asesmen.judul}
          desc={`${asesmen.jenis} • ${asesmen.kelas.nama} • ${asesmen.mapel.nama} • ${asesmen.durasiMenit} menit`}
        />
        <Link
          href={backHref}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          &larr; Kembali
        </Link>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={asesmen.jenis === "UJIAN" ? "red" : "blue"}>{asesmen.jenis}</Badge>
        {asesmen.isLatihan && <Badge tone="green">Mode Latihan</Badge>}
        {asesmen.tampilkanPembahasan && <Badge tone="slate">Pembahasan Aktif</Badge>}
        {asesmen.sinkronNilai && <Badge tone="amber">Sinkron ke Penilaian</Badge>}
      </div>

      {asesmen.deskripsi && (
        <p className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600">
          {asesmen.deskripsi}
        </p>
      )}

      {isSiswa ? (
        isAttempting ? (
          <div className="space-y-3">
            {asesmen.isLatihan && latestSub && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs text-blue-800">
                <span>
                  Anda sedang mengerjakan <strong>Percobaan #{percobaanKe}</strong> (Mode Latihan).
                </span>
                <Link
                  href={`${backHref}/${asesmen.id}`}
                  className="font-semibold underline hover:text-blue-950"
                >
                  Lihat Hasil Sebelumnya
                </Link>
              </div>
            )}
            <KerjakanAsesmenForm
              asesmenId={asesmen.id}
              soal={soalView}
              durasiMenit={asesmen.durasiMenit}
              userId={user.id}
              percobaanKe={percobaanKe}
              returnHref={`${backHref}/${asesmen.id}`}
            />
          </div>
        ) : (
          latestSub && (
            <div className="space-y-4">
              <Card
                title={
                  asesmen.isLatihan
                    ? `Hasil Percobaan #${latestSub.percobaan}`
                    : "Hasil Pengerjaan Anda"
                }
                action={
                  asesmen.isLatihan ? (
                    <Link
                      href={`${backHref}/${asesmen.id}?ulang=1`}
                      className="rounded-md bg-[#172B4D] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#243B5A]"
                    >
                      Kerjakan Ulang (Latihan)
                    </Link>
                  ) : undefined
                }
              >
                {(() => {
                  const skor100 =
                    totalPoinMaks > 0
                      ? Math.min(
                          100,
                          Math.max(0, Math.round((latestSub.nilaiTotal / totalPoinMaks) * 1000) / 10)
                        )
                      : 0;
                  const pred = predikat(skor100);
                  return (
                    <div className="flex flex-wrap items-center gap-3 pb-4">
                      <Badge tone={latestSub.status === "selesai" ? "green" : "amber"}>
                        {latestSub.status === "selesai" ? "Selesai" : "Menunggu Penilaian Esai"}
                      </Badge>
                      <span className="text-sm font-semibold text-slate-800">
                        Skor: {latestSub.nilaiTotal} / {totalPoinMaks}
                      </span>
                      {latestSub.status === "selesai" && (
                        <>
                          <span className="text-sm font-bold text-slate-900">
                            Nilai: {skor100}
                          </span>
                          <Badge tone={PRED_TONE[pred]}>Predikat {pred}</Badge>
                          {asesmen.sinkronNilai && (
                            <Badge tone="blue">Tersinkron ke Penilaian</Badge>
                          )}
                        </>
                      )}
                    </div>
                  );
                })()}

                <ul className="divide-y divide-slate-100 text-sm">
                  {parseItems(latestSub.jawaban).map((it) => {
                    const q = soalView.find((s) => s.id === it.soalId);
                    const pgBenar =
                      it.tipe === "pg" &&
                      q?.jawabanBenar !== null &&
                      q?.jawabanBenar !== undefined &&
                      it.jawabanPg === q.jawabanBenar;

                    return (
                      <li key={it.soalId} className="space-y-1.5 py-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 space-y-1">
                            <p className="font-medium text-slate-800">
                              {q ? `${q.urutan}. ${q.pertanyaan}` : "Soal"}
                            </p>
                            <p className="text-xs text-slate-600">
                              {it.tipe === "pg"
                                ? `Jawaban Anda: ${
                                    it.jawabanPg !== null && q?.pilihan[it.jawabanPg]
                                      ? `${String.fromCharCode(65 + it.jawabanPg)}. ${q.pilihan[it.jawabanPg]}`
                                      : "-"
                                  }`
                                : `Jawaban Anda: ${it.jawabanEsai || "-"}`}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            {revealKey && it.tipe === "pg" && (
                              <Badge tone={pgBenar ? "green" : "red"}>
                                {pgBenar ? "Benar" : "Salah"}
                              </Badge>
                            )}
                            <Badge tone={it.poinDiperoleh > 0 ? "green" : "slate"}>
                              {it.poinDiperoleh} / {q?.poin ?? 0} poin
                            </Badge>
                          </div>
                        </div>

                        {revealKey && (
                          <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700 space-y-1">
                            {it.tipe === "pg" &&
                              q?.jawabanBenar !== null &&
                              q?.jawabanBenar !== undefined &&
                              q.pilihan[q.jawabanBenar] && (
                                <p>
                                  <span className="font-semibold text-emerald-700">
                                    Kunci Jawaban:
                                  </span>{" "}
                                  {String.fromCharCode(65 + q.jawabanBenar)}.{" "}
                                  {q.pilihan[q.jawabanBenar]}
                                </p>
                              )}
                            {q?.pembahasan && (
                              <p className="text-slate-600">
                                <span className="font-semibold text-slate-700">Pembahasan:</span>{" "}
                                {q.pembahasan}
                              </p>
                            )}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </Card>

              {asesmen.isLatihan && riwayatSiswa.length > 0 && (
                <Card title={`Riwayat Percobaan (${riwayatSiswa.length}x) • Skor Terbaik: ${skorTerbaik}/${totalPoinMaks}`}>
                  <ul className="divide-y divide-slate-100 text-xs">
                    {riwayatSiswa.map((r) => (
                      <li key={r.id} className="flex items-center justify-between py-2">
                        <span className="font-medium text-slate-700">
                          Percobaan #{r.percobaan} &bull; {fmtDateTime(r.submitPada)}
                        </span>
                        <div className="flex items-center gap-2">
                          {r.nilaiTotal === skorTerbaik && (
                            <Badge tone="green">Terbaik</Badge>
                          )}
                          <span className="font-semibold text-slate-800">
                            {r.nilaiTotal} / {totalPoinMaks}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                </Card>
              )}
            </div>
          )
        )
      ) : (
        <div className="space-y-4">
          {(() => {
            const totalSiswaKelas = asesmen.kelas.siswa.length;
            const siswaUnikSelesai = new Set(asesmen.jawaban.map((j) => j.siswaId)).size;
            const menungguEsai = asesmen.jawaban.filter((j) => j.status === "menunggu_penilaian").length;
            const selesaiRows = asesmen.jawaban.filter((j) => j.status === "selesai");
            const nilaiList = selesaiRows.map((j) =>
              totalPoinMaks > 0
                ? Math.min(100, Math.max(0, Math.round((j.nilaiTotal / totalPoinMaks) * 1000) / 10))
                : 0
            );
            const rataKelas =
              nilaiList.length > 0
                ? (nilaiList.reduce((a, b) => a + b, 0) / nilaiList.length).toFixed(1)
                : "0";
            const nilaiMax = nilaiList.length > 0 ? Math.max(...nilaiList) : 0;

            return (
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  label="Siswa Mengerjakan"
                  value={`${siswaUnikSelesai}/${totalSiswaKelas}`}
                  accent="bg-[#172B4D]"
                />
                <StatCard
                  label="Rata-rata Nilai"
                  value={rataKelas}
                  accent="bg-emerald-500"
                  hint="skala 100"
                />
                <StatCard
                  label="Nilai Tertinggi"
                  value={nilaiMax}
                  accent="bg-sky-500"
                  hint="skala 100"
                />
                <StatCard
                  label="Menunggu Nilai Esai"
                  value={menungguEsai}
                  accent="bg-amber-500"
                />
              </div>
            );
          })()}

          <Card
            title={`Pengumpulan Siswa (${asesmen.jawaban.length})`}
            action={
              asesmen.sinkronNilai ? (
                <Link
                  href={asesmen.jenis === "KUIS" ? "/nilai?tipe=KUIS" : "/nilai"}
                  className="text-xs font-semibold text-[#2563EB] hover:underline"
                >
                  Lihat di Penilaian &rarr;
                </Link>
              ) : undefined
            }
          >
            {asesmen.jawaban.length === 0 ? (
              <EmptyState message="Belum ada siswa yang mengerjakan asesmen ini." />
            ) : (
              <div className="space-y-4">
                {asesmen.jawaban.map((j) => {
                  const items = parseItems(j.jawaban);
                  const skor100 =
                    totalPoinMaks > 0
                      ? Math.min(100, Math.max(0, Math.round((j.nilaiTotal / totalPoinMaks) * 1000) / 10))
                      : 0;
                  const pred = predikat(skor100);
                  return (
                    <div key={j.id} className="rounded-lg border border-slate-200 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-800">
                            {j.siswa.name}{" "}
                            {asesmen.isLatihan && (
                              <span className="text-xs font-normal text-slate-500">
                                (Percobaan #{j.percobaan})
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-slate-500">
                            NIS {j.siswa.nis ?? "-"} &bull; {fmtDateTime(j.submitPada)}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={j.status === "selesai" ? "green" : "amber"}>
                            {j.status === "selesai" ? "Selesai" : "Menunggu Penilaian"}
                          </Badge>
                          {j.status === "selesai" && (
                            <>
                              <Badge tone={PRED_TONE[pred]}>
                                Nilai: {skor100} ({pred})
                              </Badge>
                              {asesmen.sinkronNilai && (
                                <Badge tone="blue">Tersinkron ke Penilaian</Badge>
                              )}
                            </>
                          )}
                          <span className="text-xs font-semibold text-slate-600">
                            Skor: {j.nilaiTotal}/{totalPoinMaks}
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
