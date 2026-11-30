"use client";

import { useMemo, useState } from "react";
import { PRED_TONE, predikat } from "@/lib/grading";
import { Badge, Card } from "@/components/ui";

export type NilaiRow = {
  id: string;
  siswaName: string;
  siswaNis: string | null;
  siswaKelas: string[];
  guruName: string;
  tipe: string;
  semester: number;
  nilai: number;
  catatan: string | null;
};

type RekapSiswa = {
  nama: string;
  nis: string;
  kelas: string;
  jumlah: number;
  rata: number;
  pred: keyof typeof PRED_TONE;
};

type Filter = "semua" | "kelas";

function buildRekap(rows: NilaiRow[]): RekapSiswa[] {
  const map = new Map<
    string,
    { nama: string; nis: string; kelas: string; total: number; count: number }
  >();
  for (const r of rows) {
    const key = `${r.siswaName}|${r.siswaNis ?? ""}`;
    const cur = map.get(key) ?? {
      nama: r.siswaName,
      nis: r.siswaNis ?? "-",
      kelas: r.siswaKelas.join(", ") || "-",
      total: 0,
      count: 0,
    };
    cur.total += r.nilai;
    cur.count += 1;
    map.set(key, cur);
  }
  return [...map.values()].map((s) => {
    const rata = Number((s.total / s.count).toFixed(1));
    return {
      nama: s.nama,
      nis: s.nis,
      kelas: s.kelas,
      jumlah: s.count,
      rata,
      pred: predikat(rata),
    };
  });
}

function escapeCsv(v: string | number | null | undefined) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function GenerateNilaiPanel({
  rows,
  kelasList,
}: {
  rows: NilaiRow[];
  kelasList: string[];
}) {
  const [filter, setFilter] = useState<Filter>("semua");
  const [kelasFilter, setKelasFilter] = useState("");
  const [rekap, setRekap] = useState<RekapSiswa[] | null>(null);

  const filtered = useMemo(() => {
    if (filter === "semua") return rows;
    if (!kelasFilter) return [];
    return rows.filter((r) => r.siswaKelas.includes(kelasFilter));
  }, [rows, filter, kelasFilter]);

  const filterValid = filter === "semua" || Boolean(kelasFilter);

  function handleGenerate() {
    if (!filterValid) return;
    setRekap(buildRekap(filtered));
  }

  function handleDownloadCsv() {
    if (!filterValid || filtered.length === 0) return;
    const header = ["Siswa", "NIS", "Kelas", "Jenis", "Semester", "Nilai", "Predikat", "Guru", "Catatan"];
    const lines = [
      header.join(","),
      ...filtered.map((r) =>
        [
          r.siswaName,
          r.siswaNis ?? "-",
          r.siswaKelas.join("; ") || "-",
          r.tipe,
          r.semester,
          r.nilai,
          predikat(r.nilai),
          r.guruName,
          r.catatan ?? "",
        ]
          .map(escapeCsv)
          .join(",")
      ),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const suffix = filter === "semua" ? "semua" : kelasFilter.replace(/\s+/g, "-");
    a.download = `rekap-nilai-${suffix}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <Card title="Generate Rekap Nilai">
      <p className="text-xs text-slate-500">
        Filter keseluruhan atau per kelas, lalu generate ringkasan nilai, unduh CSV, atau cetak.
      </p>

      <div className="mt-3 space-y-2.5">
        <div>
          <label htmlFor="nilai-filter" className="block text-xs font-medium text-slate-700">
            Pilihan Rekap
          </label>
          <select
            id="nilai-filter"
            value={filter}
            onChange={(e) => {
              setFilter(e.target.value as Filter);
              setKelasFilter("");
              setRekap(null);
            }}
            className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 shadow-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#60A5FA]/25"
          >
            <option value="semua">Keseluruhan</option>
            <option value="kelas">Per Kelas</option>
          </select>
        </div>

        {filter === "kelas" && (
          <div>
            <label htmlFor="nilai-kelas" className="block text-xs font-medium text-slate-700">
              Pilih Kelas
            </label>
            <select
              id="nilai-kelas"
              value={kelasFilter}
              onChange={(e) => {
                setKelasFilter(e.target.value);
                setRekap(null);
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 shadow-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#60A5FA]/25"
            >
              <option value="">-- pilih kelas --</option>
              {kelasList.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={handleGenerate}
          disabled={!filterValid || filtered.length === 0}
          className="rounded-lg bg-[#172B4D] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#243B5A] disabled:cursor-not-allowed disabled:opacity-50"
        >
          Generate Rekap
        </button>
        <button
          type="button"
          onClick={handleDownloadCsv}
          disabled={!filterValid || filtered.length === 0}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Unduh CSV
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          disabled={!filterValid || filtered.length === 0}
          className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Cetak
        </button>
      </div>

      {rekap && (
        <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Hasil Rekap ({rekap.length} siswa)
          </p>
          <ul className="divide-y divide-slate-100 text-xs">
            {rekap.map((s) => (
              <li key={`${s.nama}-${s.nis}`} className="flex items-center justify-between gap-2 py-2">
                <div className="min-w-0">
                  <p className="truncate font-medium text-slate-800">{s.nama}</p>
                  <p className="text-[11px] text-slate-400">
                    {s.kelas} &bull; NIS {s.nis} &bull; {s.jumlah} nilai
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold tabular-nums text-slate-800">{s.rata}</span>
                  <Badge tone={PRED_TONE[s.pred]}>{s.pred}</Badge>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
