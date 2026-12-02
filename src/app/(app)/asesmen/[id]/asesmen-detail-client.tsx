"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { nilaiEsaiAsesmen, submitJawabanAsesmen, type ActionState } from "@/app/actions";
import { toastFromState } from "@/components/toast";
import { Badge, Card } from "@/components/ui";

export type SoalView = {
  id: string;
  urutan: number;
  tipe: string;
  pertanyaan: string;
  pilihan: string[];
  jawabanBenar: number | null;
  pembahasan: string | null;
  poin: number;
};

export type JawabanItemView = {
  soalId: string;
  tipe: "pg" | "esai";
  jawabanPg: number | null;
  jawabanEsai: string;
  poinDiperoleh: number;
};

function formatCountdown(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

export function KerjakanAsesmenForm({
  asesmenId,
  soal,
  durasiMenit,
  userId,
  percobaanKe = 1,
  returnHref,
}: {
  asesmenId: string;
  soal: SoalView[];
  durasiMenit: number;
  userId: string;
  percobaanKe?: number;
  returnHref?: string;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const autoSubmittedRef = useRef(false);

  const [answers, setAnswers] = useState<
    Record<string, { jawabanPg?: number | null; jawabanEsai?: string }>
  >({});
  const [confirmOpen, setConfirmOpen] = useState(false);

  const storageKey = `lms_quiz_start_${asesmenId}_${userId}_p${percobaanKe}`;
  const totalSeconds = Math.max(1, durasiMenit) * 60;
  const [sisaDetik, setSisaDetik] = useState<number>(totalSeconds);

  useEffect(() => {
    let startMs = Date.now();
    try {
      const saved = window.localStorage.getItem(storageKey);
      if (saved) {
        const parsed = Number(saved);
        if (Number.isFinite(parsed) && parsed > 0) startMs = parsed;
      } else {
        window.localStorage.setItem(storageKey, String(startMs));
      }
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }

    const tick = () => {
      const elapsed = Math.floor((Date.now() - startMs) / 1000);
      const left = Math.max(0, totalSeconds - elapsed);
      setSisaDetik(left);
      if (left <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        formRef.current?.requestSubmit();
      }
    };

    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [storageKey, totalSeconds]);

  const [state, formAction, pending] = useActionState(
    async (_prev: ActionState, fd: FormData) => {
      const res = await submitJawabanAsesmen(fd);
      toastFromState(res);
      if (res?.success) {
        try {
          window.localStorage.removeItem(storageKey);
        } catch {
          // noop
        }
        if (returnHref) {
          router.replace(returnHref);
          router.refresh();
        }
      } else {
        autoSubmittedRef.current = false;
      }
      return res;
    },
    undefined
  );

  const isAnswered = (s: SoalView) => {
    const a = answers[s.id];
    if (!a) return false;
    if (s.tipe === "pg") return typeof a.jawabanPg === "number";
    return Boolean(a.jawabanEsai?.trim());
  };

  const terjawabCount = soal.filter(isAnswered).length;
  const belumCount = soal.length - terjawabCount;
  const progressPct = soal.length > 0 ? Math.round((terjawabCount / soal.length) * 100) : 0;

  const timerTone =
    sisaDetik <= 60
      ? "border-red-300 bg-red-50 text-red-700"
      : sisaDetik <= 300
        ? "border-amber-300 bg-amber-50 text-amber-800"
        : "border-slate-200 bg-white text-slate-800";

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <input type="hidden" name="asesmenId" value={asesmenId} />
      <input type="hidden" name="jawabanJson" value={JSON.stringify(answers)} />

      {/* Bar Timer & Progres Sticky */}
      <div className="sticky top-2 z-20 rounded-xl border border-slate-200 bg-white/95 p-3.5 shadow-sm backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-700">
              Progres Pengerjaan: {terjawabCount} / {soal.length} soal ({progressPct}%)
            </p>
            <div className="h-2 w-48 overflow-hidden rounded-full bg-slate-100 sm:w-64">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div
            className={`rounded-lg border px-3 py-1.5 text-xs font-bold tabular-nums ${timerTone}`}
            aria-live="polite"
          >
            Sisa Waktu: {formatCountdown(sisaDetik)}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {soal.map((s) => {
            const done = isAnswered(s);
            return (
              <button
                key={s.id}
                type="button"
                onClick={() =>
                  document.getElementById(`soal-${s.id}`)?.scrollIntoView({
                    behavior: "smooth",
                    block: "center",
                  })
                }
                className={`h-7 w-7 rounded-md text-xs font-semibold transition ${
                  done
                    ? "bg-emerald-600 text-white hover:bg-emerald-700"
                    : "border border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
                }`}
                title={`Ke soal ${s.urutan}${done ? " (sudah dijawab)" : " (belum dijawab)"}`}
              >
                {s.urutan}
              </button>
            );
          })}
        </div>
      </div>

      {state?.error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      {soal.map((s) => (
        <div key={s.id} id={`soal-${s.id}`}>
          <Card>
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-slate-800">
                  {s.urutan}. {s.pertanyaan}
                </p>
                <Badge tone="slate">{s.poin} poin</Badge>
              </div>

              {s.tipe === "pg" ? (
                <div className="space-y-2">
                  {s.pilihan.map((opt, oi) => {
                    const selected = answers[s.id]?.jawabanPg === oi;
                    return (
                      <label
                        key={oi}
                        className={`flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition ${
                          selected
                            ? "border-[#2563EB] bg-blue-50/70 font-medium text-slate-900"
                            : "border-slate-200 text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="radio"
                          name={`soal-${s.id}`}
                          checked={selected}
                          onChange={() =>
                            setAnswers((prev) => ({
                              ...prev,
                              [s.id]: { ...prev[s.id], jawabanPg: oi },
                            }))
                          }
                        />
                        <span>
                          {String.fromCharCode(65 + oi)}. {opt}
                        </span>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <textarea
                  rows={3}
                  value={answers[s.id]?.jawabanEsai ?? ""}
                  onChange={(e) =>
                    setAnswers((prev) => ({
                      ...prev,
                      [s.id]: { ...prev[s.id], jawabanEsai: e.target.value },
                    }))
                  }
                  placeholder="Tulis jawaban esai Anda di sini..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#2563EB] focus:ring-2 focus:ring-[#60A5FA]/25"
                />
              )}
            </div>
          </Card>
        </div>
      ))}

      {!confirmOpen ? (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={pending || soal.length === 0}
            onClick={() => setConfirmOpen(true)}
            className="rounded-lg bg-[#172B4D] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#243B5A] disabled:opacity-50"
          >
            {pending ? "Mengirim..." : "Kumpulkan Jawaban"}
          </button>
          {belumCount > 0 && (
            <span className="text-xs text-amber-700">
              Masih ada {belumCount} soal belum dijawab.
            </span>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 space-y-3">
          <p className="text-sm font-semibold text-slate-800">
            Konfirmasi Pengumpulan Jawaban
          </p>
          <p className="text-xs text-slate-600">
            {belumCount > 0
              ? `Anda masih memiliki ${belumCount} soal yang belum dijawab. Yakin ingin mengumpulkan sekarang?`
              : `Semua ${soal.length} soal sudah dijawab. Yakin ingin mengumpulkan jawaban sekarang?`}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={pending}
              className="rounded-lg bg-[#172B4D] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#243B5A] disabled:opacity-50"
            >
              {pending ? "Mengirim..." : "Ya, Kumpulkan Sekarang"}
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={() => setConfirmOpen(false)}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Periksa Lagi
            </button>
          </div>
        </div>
      )}
    </form>
  );
}

export function NilaiEsaiForm({
  jawabanId,
  soal,
  items,
}: {
  jawabanId: string;
  soal: SoalView[];
  items: JawabanItemView[];
}) {
  const initial: Record<string, number> = {};
  for (const it of items) {
    if (it.tipe === "esai") initial[it.soalId] = it.poinDiperoleh;
  }
  const [skor, setSkor] = useState<Record<string, number>>(initial);

  const [, formAction, pending] = useActionState(
    async (_prev: ActionState, fd: FormData) => {
      const res = await nilaiEsaiAsesmen(fd);
      toastFromState(res);
      return res;
    },
    undefined
  );

  const esaiItems = items.filter((it) => it.tipe === "esai");
  if (esaiItems.length === 0) return null;

  return (
    <form action={formAction} className="mt-3 space-y-2 border-t border-slate-100 pt-3">
      <input type="hidden" name="jawabanId" value={jawabanId} />
      <input type="hidden" name="skorJson" value={JSON.stringify(skor)} />
      {esaiItems.map((it) => {
        const q = soal.find((s) => s.id === it.soalId);
        return (
          <div key={it.soalId} className="rounded-lg bg-slate-50 p-3 text-xs space-y-1.5">
            <p className="font-semibold text-slate-700">
              {q ? `${q.urutan}. ${q.pertanyaan}` : "Soal Esai"} (maks {q?.poin ?? 100} poin)
            </p>
            <p className="text-slate-600">Jawaban: {it.jawabanEsai || "-"}</p>
            <label className="inline-flex items-center gap-2 font-medium text-slate-700">
              Poin Esai:
              <input
                type="number"
                min={0}
                max={q?.poin ?? 100}
                value={skor[it.soalId] ?? 0}
                onChange={(e) =>
                  setSkor((p) => ({ ...p, [it.soalId]: Number(e.target.value) || 0 }))
                }
                className="w-20 rounded border border-slate-300 bg-white px-2 py-1 text-xs"
              />
            </label>
          </div>
        );
      })}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-[#172B4D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#243B5A] disabled:opacity-50"
      >
        {pending ? "Menyimpan..." : "Simpan Nilai Esai"}
      </button>
    </form>
  );
}
