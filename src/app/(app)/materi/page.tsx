import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { requireRole } from "@/lib/guard";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui";
import { ActionForm, DeleteForm, Field, TextArea } from "@/components/forms";
import { createMateri, deleteMateri } from "@/app/actions";

function fmt(d: Date) {
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
}

export default async function MateriPage() {
  const user = await getSession();
  if (!user) return null;
  requireRole(user.role, ["ADMIN", "GURU", "SISWA"]);

  const isSiswa = user.role === "SISWA";
  const isGuru = user.role === "GURU";
  const canCreate = user.role === "GURU" || user.role === "ADMIN";

  const [materiList, kelasList, mapelList] = await Promise.all([
    prisma.materi.findMany({
      where: isSiswa
        ? { kelas: { siswa: { some: { id: user.id } } } }
        : isGuru
          ? { guruId: user.id }
          : {},
      include: {
        mapel: { select: { nama: true } },
        kelas: { select: { nama: true } },
        guru: { select: { name: true } },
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
        title="Materi Pembelajaran"
        desc={
          isSiswa
            ? "Akses materi pembelajaran dari guru untuk kelas Anda."
            : "Bagikan materi pembelajaran (tautan atau dokumen) ke kelas yang Anda ampu."
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className={canCreate ? "space-y-4 lg:col-span-2" : "space-y-4 lg:col-span-3"}>
          {materiList.length === 0 ? (
            <EmptyState message="Belum ada materi pembelajaran." />
          ) : (
            materiList.map((m) => {
              const isLink = m.tipeLampiran === "link" && /^https?:\/\//i.test(m.lampiranUrl);
              const bisaHapus = user.role === "ADMIN" || m.guruId === user.id;
              return (
                <Card key={m.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-semibold text-slate-800">{m.judul}</h3>
                        <Badge tone={m.tipeLampiran === "link" ? "blue" : "amber"}>
                          {m.tipeLampiran === "link" ? "Tautan" : "Dokumen"}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500">
                        {m.kelas.nama} &bull; {m.mapel.nama} &bull; Oleh {m.guru.name} &bull; {fmt(m.dibuatPada)}
                      </p>
                      {m.deskripsi && (
                        <p className="pt-1 text-sm text-slate-600">{m.deskripsi}</p>
                      )}
                      <div className="pt-2">
                        {isLink ? (
                          <a
                            href={m.lampiranUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-md bg-[#2563EB]/10 px-3 py-1.5 text-xs font-semibold text-[#2563EB] transition hover:bg-[#2563EB]/15"
                          >
                            Buka Lampiran &rarr;
                          </a>
                        ) : (
                          <span className="inline-flex items-center rounded-md bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">
                            Lampiran: {m.lampiranUrl}
                          </span>
                        )}
                      </div>
                    </div>
                    {bisaHapus && (
                      <DeleteForm
                        action={deleteMateri}
                        id={m.id}
                        confirm={`Hapus materi "${m.judul}"?`}
                      />
                    )}
                  </div>
                </Card>
              );
            })
          )}
        </div>

        {canCreate && (
          <div>
            <ActionForm action={createMateri} title="Tambah Materi Baru">
              <Field label="Judul Materi" name="judul" required placeholder="Contoh: Pengenalan Basis Data" />
              <Field
                label="Mata Pelajaran"
                name="mapelId"
                required
                options={mapelList.map((mp) => ({ value: mp.id, label: mp.nama }))}
              />
              <Field
                label="Kelas"
                name="kelasId"
                required
                options={kelasList.map((k) => ({ value: k.id, label: k.nama }))}
              />
              <Field
                label="Tipe Lampiran"
                name="tipeLampiran"
                required
                defaultValue="link"
                options={[
                  { value: "link", label: "Tautan (Google Drive / YouTube / Web)" },
                  { value: "dokumen", label: "Nama / File Dokumen" },
                ]}
              />
              <Field
                label="URL / Nama Dokumen"
                name="lampiranUrl"
                required
                placeholder="https://drive.google.com/..."
              />
              <TextArea label="Deskripsi" name="deskripsi" placeholder="Ringkasan singkat isi materi..." />
            </ActionForm>
          </div>
        )}
      </div>
    </div>
  );
}
