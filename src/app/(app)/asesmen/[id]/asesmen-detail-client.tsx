"use client";

import { useActionState, useState } from "react";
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
  poin: number;
};

export type JawabanItemView = {
  soalId: string;
  tipe: "pg" | "esai";
  jawabanPg: number | null;
  jawabanEsai: string;
  poinDiperoleh: number;
};

export function KerjakanAsesmenForm({
  asesmenId,
  soal,
}: {
  asesmenId: string;
  soal: SoalView[];
}) {
  const [answers, setAnswers] = useState<
    Record<string, { jawabanPg?: number | null; jawabanEsai?: string }>
  >({});

  const [state, formAction, pending] = useActionState(
    async (_prev: ActionState, fd: FormData) => {
      const res = await submitJawabanAsesmen(fd);
      toastFromState(res);
      return res;
    },
    undefined
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="asesmenId" value={asesmenId} />
      <input type="hidden" name="jawabanJson" value={JSON.stringify(answers)} />

      {state?.error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {state.error}
        </p>
      )}

      {soal.map((s) => (
        <Card key={s.id}>
          <div className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-semibold text-slate-800">
                {s.urutan}. {s.pertanyaan}
              </p>
              <Badge tone="slate">{s.poin} poin</Badge>
            </div>

            {s.tipe === "pg" ? (
              <div className="space-y-2">
                {s.pilihan.map((opt, oi) => (
                  <label
                    key={oi}
                    className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700 transition hover:bg-slate-50"
                  >
                    <input
                      type="radio"
                      name={`soal-${s.id}`}
                      checked={answers[s.id]?.jawabanPg === oi}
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
                ))}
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
      ))}

      <button
        type="submit"
        disabled={pending}
        className="rounded-lg bg-[#172B4D] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#243B5A] disabled:opacity-50"
      >
        {pending ? "Mengirim..." : "Kumpulkan Jawaban"}
      </button>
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
