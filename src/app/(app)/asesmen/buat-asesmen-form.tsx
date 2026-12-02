"use client";

import { useActionState, useState } from "react";
import { createAsesmen, type ActionState } from "@/app/actions";
import { toastFromState } from "@/components/toast";

type SoalDraft = {
  tipe: "pg" | "esai";
  pertanyaan: string;
  pilihan: string[];
  jawabanBenar: number;
  pembahasan: string;
  poin: number;
};

const emptyPg = (): SoalDraft => ({
  tipe: "pg",
  pertanyaan: "",
  pilihan: ["", "", "", ""],
  jawabanBenar: 0,
  pembahasan: "",
  poin: 10,
});

const emptyEsai = (): SoalDraft => ({
  tipe: "esai",
  pertanyaan: "",
  pilihan: [],
  jawabanBenar: 0,
  pembahasan: "",
  poin: 20,
});

export function BuatAsesmenForm({
  mapelList,
  kelasList,
  defaultJenis = "KUIS",
  lockJenis = false,
  title = "Buat Kuis / Ujian Baru",
}: {
  mapelList: { id: string; nama: string }[];
  kelasList: { id: string; nama: string }[];
  defaultJenis?: "KUIS" | "UJIAN";
  lockJenis?: boolean;
  title?: string;
}) {
  const [soal, setSoal] = useState<SoalDraft[]>([emptyPg()]);
  const [isLatihan, setIsLatihan] = useState(false);
  const [tampilkanPembahasan, setTampilkanPembahasan] = useState(true);
  const [sinkronNilai, setSinkronNilai] = useState(true);

  const [state, formAction, pending] = useActionState(
    async (_prev: ActionState, fd: FormData) => {
      const res = await createAsesmen(fd);
      toastFromState(res);
      if (res?.success) {
        setSoal([emptyPg()]);
        setIsLatihan(false);
        setTampilkanPembahasan(true);
        setSinkronNilai(true);
      }
      return res;
    },
    undefined
  );

  function updateSoal(idx: number, patch: Partial<SoalDraft>) {
    setSoal((prev) => prev.map((s, i) => (i === idx ? { ...s, ...patch } : s)));
  }

  function updatePilihan(soalIdx: number, optIdx: number, val: string) {
    setSoal((prev) =>
      prev.map((s, i) => {
        if (i !== soalIdx) return s;
        const next = [...s.pilihan];
        next[optIdx] = val;
        return { ...s, pilihan: next };
      })
    );
  }

  return (
    <form
      action={formAction}
      className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <h3 className="text-sm font-semibold text-slate-700">{title}</h3>

      {state?.error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          {state.error}
        </p>
      )}
      {state?.success && (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
          {state.success}
        </p>
      )}

      <input type="hidden" name="soalJson" value={JSON.stringify(soal)} />
      <input type="hidden" name="isLatihan" value={String(isLatihan)} />
      <input type="hidden" name="tampilkanPembahasan" value={String(tampilkanPembahasan)} />
      <input type="hidden" name="sinkronNilai" value={String(sinkronNilai)} />
      {lockJenis && <input type="hidden" name="jenis" value={defaultJenis} />}

      <div>
        <label htmlFor="as-judul" className="block text-sm font-medium text-slate-700">
          Judul <span className="text-red-500">*</span>
        </label>
        <input
          id="as-judul"
          name="judul"
          required
          placeholder={defaultJenis === "KUIS" ? "Contoh: Kuis Bab 1 Aljabar" : "Contoh: Kuis Bab 1 / UTS Ganjil"}
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-blue-100"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        {!lockJenis && (
          <div>
            <label htmlFor="as-jenis" className="block text-sm font-medium text-slate-700">
              Jenis
            </label>
            <select
              id="as-jenis"
              name="jenis"
              defaultValue={defaultJenis}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#2563EB]"
            >
              <option value="KUIS">Kuis</option>
              <option value="UJIAN">Ujian</option>
            </select>
          </div>
        )}
        <div className={lockJenis ? "col-span-2" : ""}>
          <label htmlFor="as-durasi" className="block text-sm font-medium text-slate-700">
            Durasi (menit)
          </label>
          <input
            id="as-durasi"
            name="durasiMenit"
            type="number"
            min={1}
            max={300}
            defaultValue={defaultJenis === "KUIS" ? 20 : 30}
            required
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#2563EB]"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="as-mapel" className="block text-sm font-medium text-slate-700">
            Mapel
          </label>
          <select
            id="as-mapel"
            name="mapelId"
            required
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#2563EB]"
          >
            {mapelList.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nama}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="as-kelas" className="block text-sm font-medium text-slate-700">
            Kelas
          </label>
          <select
            id="as-kelas"
            name="kelasId"
            required
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#2563EB]"
          >
            {kelasList.map((k) => (
              <option key={k.id} value={k.id}>
                {k.nama}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="as-desk" className="block text-sm font-medium text-slate-700">
          Deskripsi
        </label>
        <textarea
          id="as-desk"
          name="deskripsi"
          rows={2}
          placeholder="Petunjuk pengerjaan..."
          className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#2563EB]"
        />
      </div>

      <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-xs text-slate-700">
        <p className="font-semibold text-slate-700">Pengaturan Pengerjaan</p>
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={isLatihan}
            onChange={(e) => setIsLatihan(e.target.checked)}
            className="rounded border-slate-300"
          />
          <span>Mode Latihan (siswa boleh mengerjakan berulang kali)</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={tampilkanPembahasan}
            onChange={(e) => setTampilkanPembahasan(e.target.checked)}
            className="rounded border-slate-300"
          />
          <span>Tampilkan kunci jawaban &amp; pembahasan setelah selesai</span>
        </label>
        <label className="flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            checked={sinkronNilai}
            onChange={(e) => setSinkronNilai(e.target.checked)}
            className="rounded border-slate-300"
          />
          <span>Sinkronkan nilai otomatis ke halaman Penilaian</span>
        </label>
      </div>

      <div className="space-y-3 border-t border-slate-100 pt-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Daftar Soal ({soal.length})
          </span>
          <div className="flex gap-1.5">
            <button
              type="button"
              onClick={() => setSoal((p) => [...p, emptyPg()])}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              + PG
            </button>
            <button
              type="button"
              onClick={() => setSoal((p) => [...p, emptyEsai()])}
              className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              + Esai
            </button>
          </div>
        </div>

        {soal.map((s, idx) => (
          <div key={idx} className="space-y-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-700">
                Soal #{idx + 1} ({s.tipe === "pg" ? "Pilihan Ganda" : "Esai"})
              </span>
              <div className="flex items-center gap-2">
                <label className="text-[11px] text-slate-500">
                  Poin:
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={s.poin}
                    onChange={(e) => updateSoal(idx, { poin: Number(e.target.value) || 10 })}
                    className="ml-1 w-14 rounded border border-slate-300 bg-white px-1.5 py-0.5 text-xs"
                  />
                </label>
                {soal.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setSoal((p) => p.filter((_, i) => i !== idx))}
                    className="text-xs text-red-600 hover:underline"
                  >
                    Hapus
                  </button>
                )}
              </div>
            </div>

            <textarea
              value={s.pertanyaan}
              onChange={(e) => updateSoal(idx, { pertanyaan: e.target.value })}
              rows={2}
              placeholder="Tulis pertanyaan..."
              className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-[#2563EB]"
            />

            {s.tipe === "pg" && (
              <div className="space-y-1.5">
                {s.pilihan.map((opt, oi) => (
                  <div key={oi} className="flex items-center gap-2">
                    <input
                      type="radio"
                      name={`kunci-${idx}`}
                      checked={s.jawabanBenar === oi}
                      onChange={() => updateSoal(idx, { jawabanBenar: oi })}
                      title="Tandai sebagai jawaban benar"
                    />
                    <input
                      type="text"
                      value={opt}
                      onChange={(e) => updatePilihan(idx, oi, e.target.value)}
                      placeholder={`Pilihan ${String.fromCharCode(65 + oi)}`}
                      className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs outline-none focus:border-[#2563EB]"
                    />
                  </div>
                ))}
              </div>
            )}

            <input
              type="text"
              value={s.pembahasan}
              onChange={(e) => updateSoal(idx, { pembahasan: e.target.value })}
              placeholder="Pembahasan / penjelasan jawaban (opsional)..."
              className="w-full rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 outline-none focus:border-[#2563EB]"
            />
          </div>
        ))}
      </div>

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-[#172B4D] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#243B5A] disabled:opacity-50"
      >
        {pending ? "Menyimpan..." : lockJenis && defaultJenis === "KUIS" ? "Simpan Kuis" : "Simpan Asesmen"}
      </button>
    </form>
  );
}
