import Link from "next/link";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { Badge, Card, DataTable, EmptyState, PageHeader } from "@/components/ui";
import { ActionForm, DeleteForm, EditNilaiForm, Field } from "@/components/forms";
import { createNilai, deleteNilai } from "@/app/actions";
import { PRED_TONE, predikat, TIPE_NILAI } from "@/lib/grading";
import { GenerateNilaiPanel } from "./generate-nilai";

export default async function NilaiPage({
  searchParams,
}: {
  searchParams: Promise<{ tipe?: string }>;
}) {
  const user = await getSession();
  if (!user) return null;
  requireRole(user.role, ["ADMIN", "GURU", "SISWA", "KEPSEK", "KURIKULUM"]);

  const { tipe: tipeParam } = await searchParams;
  const tipeFilter =
    tipeParam && TIPE_NILAI.includes(tipeParam as (typeof TIPE_NILAI)[number])
      ? tipeParam
      : "SEMUA";

  const isSiswa = user.role === "SISWA";
  const isGuru = user.role === "GURU";
  const canGrade = user.role === "GURU" || user.role === "ADMIN";
  const canGenerate = user.role === "ADMIN" || user.role === "KEPSEK" || user.role === "KURIKULUM";

  const nilai = await prisma.nilai.findMany({
    where: isSiswa ? { siswaId: user.id } : {},
    include: {
      siswa: {
        select: {
          id: true,
          name: true,
          nis: true,
          kelasDiikuti: { select: { nama: true } },
        },
      },
      guru: { select: { name: true } },
      asesmen: { select: { id: true, judul: true, jenis: true } },
    },
    orderBy: { id: "desc" },
  });

  // Guru melihat nilai siswa di kelas yang ia ampu ATAU nilai dari kuis/tugas yang ia buat.
  const siswaAmpu = user.role === "GURU"
    ? await prisma.kelas.findMany({
        where: { guruId: user.id },
        select: { siswa: { select: { id: true } } },
      })
    : [];
  const idSiswaAmpu = new Set(siswaAmpu.flatMap((k) => k.siswa.map((s) => s.id)));

  const nilaiScope = isSiswa
    ? nilai
    : user.role === "GURU"
      ? nilai.filter((n) => idSiswaAmpu.has(n.siswaId) || n.guruId === user.id)
      : nilai;

  const nilaiTerlihat =
    tipeFilter === "SEMUA"
      ? nilaiScope
      : nilaiScope.filter((n) => n.tipe === tipeFilter);

  const siswa = await prisma.user.findMany({
    where: {
      role: "SISWA",
      active: true,
      ...(user.role === "GURU" ? { id: { in: [...idSiswaAmpu] } } : {}),
    },
    orderBy: { name: "asc" },
  });
  const tahunAktif = await prisma.tahunAjaran.findFirst({ where: { aktif: true } });
  const kelasList = canGenerate
    ? (await prisma.kelas.findMany({ select: { nama: true }, orderBy: { nama: "asc" } })).map((k) => k.nama)
    : [];

  // Tugas untuk dropdown dibatasi ke tugas milik guru yang sedang login.
  const tugasOpsi = await prisma.tugas.findMany({
    where: isGuru ? { guruId: user.id } : {},
    select: { id: true, judul: true, kelas: { select: { nama: true } } },
    orderBy: { deadline: "desc" },
    take: 50,
  });

  const dapatUbah = (guruId: string) => user.role === "ADMIN" || guruId === user.id;

  return (
    <div className="space-y-4">
      <PageHeader
        title={canGenerate && !canGrade ? "Generate Nilai" : "Penilaian"}
        desc={
          isSiswa
            ? "Daftar nilai yang sudah masuk (termasuk hasil kuis & tugas)."
            : canGenerate && !canGrade
              ? "Pantau dan generate rekap nilai siswa."
              : "Input dan pantau nilai siswa termasuk nilai otomatis dari kuis & tugas."
        }
      />

      <div className="flex flex-wrap gap-2">
        {(["SEMUA", ...TIPE_NILAI] as const).map((t) => {
          const active = tipeFilter === t;
          const count = t === "SEMUA" ? nilaiScope.length : nilaiScope.filter((n) => n.tipe === t).length;
          return (
            <Link
              key={t}
              href={t === "SEMUA" ? "/nilai" : `/nilai?tipe=${t}`}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                active
                  ? "bg-[#172B4D] text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {t === "SEMUA" ? "Semua" : t} ({count})
            </Link>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          <Card title={`Total ${nilaiTerlihat.length} nilai`}>
            {nilaiTerlihat.length === 0 ? (
              <EmptyState message="Belum ada data nilai." />
            ) : (
                <DataTable
                  minWidth={640}
                  caption="Daftar nilai siswa"
                  head={
                    <>
                      <th scope="col" className="w-[24%]">Siswa</th>
                      <th scope="col" className="w-[13%]">Jenis</th>
                      <th scope="col" className="w-[9%]">Sem.</th>
                      <th scope="col" className="w-[10%] text-right">Nilai</th>
                      <th scope="col" className="w-[12%] text-right">Predikat</th>
                      <th scope="col" className="w-[20%]">Catatan</th>
                      {canGrade && <th scope="col" className="w-[12%] text-right">Aksi</th>}
                    </>
                  }
                >
                {nilaiTerlihat.map((n) => (
                  <tr key={n.id} className="transition hover:bg-slate-50">
                    <td className="truncate font-medium text-slate-800">
                      {n.siswa.name}
                      <p className="truncate text-xs font-normal text-slate-400">
                        {n.siswa.nis ? `NIS ${n.siswa.nis}` : ""}
                      </p>
                    </td>
                    <td>
                      <Badge tone={n.tipe === "KUIS" ? "blue" : "slate"}>{n.tipe}</Badge>
                    </td>
                    <td className="text-slate-600">{n.semester}</td>
                    <td className="text-right font-semibold text-slate-800">{n.nilai}</td>
                    <td className="text-right">
                      <Badge tone={PRED_TONE[predikat(n.nilai)]}>{predikat(n.nilai)}</Badge>
                    </td>
                    <td className="truncate text-xs text-slate-500" title={n.catatan ?? undefined}>
                      <span className="block truncate">{n.catatan ?? "-"}</span>
                      {n.asesmen && (isSiswa || isGuru || user.role === "ADMIN") && (
                        <Link
                          href={n.asesmen.jenis === "KUIS" ? `/kuis/${n.asesmen.id}` : `/asesmen/${n.asesmen.id}`}
                          className="text-[11px] font-semibold text-[#2563EB] hover:underline"
                        >
                          Buka {n.asesmen.jenis === "KUIS" ? "Kuis" : "Asesmen"} &rarr;
                        </Link>
                      )}
                    </td>
                    {canGrade && (
                      <td className="text-right">
                        {dapatUbah(n.guruId) ? (
                          <div className="flex justify-end gap-2">
                            <EditNilaiForm
                              id={n.id}
                              defaultNilai={n.nilai}
                              defaultCatatan={n.catatan}
                            />
                            <DeleteForm
                              action={deleteNilai}
                              id={n.id}
                              confirm={`Hapus nilai ${n.nilai} untuk ${n.siswa.name}?`}
                            />
                          </div>
                        ) : (
                          <span className="text-xs text-slate-300">-</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </DataTable>
            )}
          </Card>
        </div>

        {(canGrade || canGenerate) && (
          <div className="space-y-6">
            {canGenerate && (
              <GenerateNilaiPanel
                kelasList={kelasList}
                rows={nilaiTerlihat.map((n) => ({
                  id: n.id,
                  siswaName: n.siswa.name,
                  siswaNis: n.siswa.nis,
                  siswaKelas: n.siswa.kelasDiikuti.map((k) => k.nama),
                  guruName: n.guru.name,
                  tipe: n.tipe,
                  semester: n.semester,
                  nilai: n.nilai,
                  catatan: n.catatan,
                }))}
              />
            )}
            {canGrade && (
              <ActionForm action={createNilai} title="Input Nilai Baru">
                <Field
                  label="Siswa"
                  name="siswaId"
                  required
                  options={siswa.map((s) => ({ value: s.id, label: `${s.name} (${s.nis ?? "-"})` }))}
                />
                <Field
                  label="Jenis"
                  name="tipe"
                  required
                  defaultValue="HARIAN"
                  options={TIPE_NILAI.map((t) => ({ value: t, label: t }))}
                />
                <Field label="Semester" name="semester" type="number" defaultValue={tahunAktif?.semester ?? 1} min={1} max={12} required />
                <Field label="Nilai (0-100)" name="nilai" type="number" min={0} max={100} step={0.1} required />
                <Field
                  label="Tugas (untuk nilai bertipe TUGAS)"
                  name="tugasId"
                  hint="Pilih tugas bila nilainya dari pengumpulan tugas."
                  options={[
                    { value: "", label: "-- tidak ada --" },
                    ...tugasOpsi.map((t) => ({ value: t.id, label: `${t.judul} (${t.kelas.nama})` })),
                  ]}
                />
                <Field label="Catatan" name="catatan" hint="Catatan untuk siswa, opsional." />
              </ActionForm>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
