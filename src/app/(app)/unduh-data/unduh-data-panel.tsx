"use client";

import { useMemo, useState } from "react";
import { Badge, Card, DataTable, EmptyState } from "@/components/ui";

export type ExportSiswaRow = {
  id: string;
  name: string;
  email: string;
  nis: string | null;
  phone: string | null;
  gender: string | null;
  active: boolean;
  kelas: string[];
};

export type ExportGuruRow = {
  id: string;
  name: string;
  email: string;
  nip: string | null;
  phone: string | null;
  gender: string | null;
  active: boolean;
  kelas: string[];
};

type Entitas = "siswa" | "guru";
type Filter = "semua" | "kelas";

function escapeCsv(v: string | number | null | undefined) {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function UnduhDataPanel({
  siswa,
  guru,
  kelasList,
}: {
  siswa: ExportSiswaRow[];
  guru: ExportGuruRow[];
  kelasList: string[];
}) {
  const [entitas, setEntitas] = useState<Entitas>("siswa");
  const [filter, setFilter] = useState<Filter>("semua");
  const [kelasFilter, setKelasFilter] = useState("");

  const filtered = useMemo(() => {
    const base = entitas === "siswa" ? siswa : guru;
    if (filter === "semua") return base;
    if (!kelasFilter) return [];
    return base.filter((row) => row.kelas.includes(kelasFilter));
  }, [entitas, filter, kelasFilter, siswa, guru]);

  const filterValid = filter === "semua" || Boolean(kelasFilter);

  function handleDownloadCsv() {
    if (!filterValid || filtered.length === 0) return;
    const idCol = entitas === "siswa" ? "NIS" : "NIP";
    const header = ["Nama", "Email", idCol, "Kelas", "No. HP", "Jenis Kelamin", "Status"];
    const lines = [
      header.join(","),
      ...filtered.map((r) => {
        const nomorInduk = "nis" in r ? r.nis : r.nip;
        return [
          r.name,
          r.email,
          nomorInduk ?? "-",
          r.kelas.join("; ") || "-",
          r.phone ?? "-",
          r.gender ?? "-",
          r.active ? "Aktif" : "Nonaktif",
        ]
          .map(escapeCsv)
          .join(",");
      }),
    ];

    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const suffix = filter === "semua" ? "semua" : kelasFilter.replace(/\s+/g, "-");
    a.download = `data-${entitas}-${suffix}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <Card title="Filter Ekspor Data">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="unduh-entitas" className="block text-sm font-medium text-slate-700">
              Jenis Data
            </label>
            <select
              id="unduh-entitas"
              value={entitas}
              onChange={(e) => {
                setEntitas(e.target.value as Entitas);
                setFilter("semua");
                setKelasFilter("");
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#60A5FA]/25"
            >
              <option value="siswa">Data Siswa</option>
              <option value="guru">Data Guru</option>
            </select>
          </div>

          <div>
            <label htmlFor="unduh-filter" className="block text-sm font-medium text-slate-700">
              Pilihan Unduhan
            </label>
            <select
              id="unduh-filter"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value as Filter);
                setKelasFilter("");
              }}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#60A5FA]/25"
            >
              <option value="semua">Keseluruhan</option>
              <option value="kelas">Per Kelas</option>
            </select>
          </div>

          {filter === "kelas" && (
            <div>
              <label htmlFor="unduh-kelas" className="block text-sm font-medium text-slate-700">
                Pilih Kelas
              </label>
              <select
                id="unduh-kelas"
                value={kelasFilter}
                onChange={(e) => setKelasFilter(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 shadow-sm outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#60A5FA]/25"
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

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleDownloadCsv}
            disabled={!filterValid || filtered.length === 0}
            className="rounded-lg bg-[#172B4D] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#243B5A] disabled:cursor-not-allowed disabled:opacity-50"
          >
            Unduh CSV ({filtered.length} data)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            disabled={!filterValid || filtered.length === 0}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cetak
          </button>
        </div>
      </Card>

      <Card title={`Pratinjau ${entitas === "siswa" ? "Data Siswa" : "Data Guru"} (${filtered.length})`}>
        {!filterValid ? (
          <EmptyState message="Pilih kelas terlebih dahulu untuk menampilkan data." />
        ) : filtered.length === 0 ? (
          <EmptyState message="Tidak ada data pada filter yang dipilih." />
        ) : (
          <DataTable
            minWidth={560}
            caption="Pratinjau data ekspor"
            head={
              <>
                <th scope="col" className="w-[26%]">Nama</th>
                <th scope="col" className="w-[26%]">Email</th>
                <th scope="col" className="w-[16%]">{entitas === "siswa" ? "NIS" : "NIP"}</th>
                <th scope="col" className="w-[20%]">Kelas</th>
                <th scope="col" className="w-[12%] text-right">Status</th>
              </>
            }
          >
            {filtered.map((r) => {
              const nomorInduk = "nis" in r ? r.nis : r.nip;
              return (
                <tr key={r.id} className="transition hover:bg-slate-50">
                  <td className="truncate font-medium text-slate-800">{r.name}</td>
                  <td className="truncate text-slate-600">{r.email}</td>
                  <td className="text-xs tabular-nums text-slate-600">{nomorInduk ?? "-"}</td>
                  <td className="truncate text-xs text-slate-500">{r.kelas.join(", ") || "-"}</td>
                  <td className="text-right">
                    <Badge tone={r.active ? "green" : "red"}>
                      {r.active ? "Aktif" : "Nonaktif"}
                    </Badge>
                  </td>
                </tr>
              );
            })}
          </DataTable>
        )}
      </Card>
    </div>
  );
}
