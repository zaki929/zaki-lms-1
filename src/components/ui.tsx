import Link from "next/link";

export function Card({
  title,
  children,
  action,
  className = "",
}: {
  title?: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-xl border border-[#E2E8F0] bg-white shadow-[0_1px_2px_rgba(23,43,77,0.04)] ${className}`}>
      {title && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0]/80 px-4 py-3 sm:px-5">
          <h2 className="text-sm font-semibold text-[#172B4D]">{title}</h2>
          {action}
        </header>
      )}
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  accent = "bg-[#2563EB]",
}: {
  label: string;
  value: string | number;
  hint?: string;
  accent?: string;
}) {
  return (
    <div className="flex items-center gap-4 rounded-xl border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_2px_rgba(23,43,77,0.04)] sm:p-5">
      <div className={`h-10 w-1 shrink-0 rounded-full ${accent}`} aria-hidden="true" />
      <div className="min-w-0">
        <p className="truncate text-xs font-medium text-slate-500">{label}</p>
        <p className="mt-0.5 text-2xl font-semibold tracking-tight text-[#172B4D]">{value}</p>
        {hint && <p className="truncate text-xs text-slate-400">{hint}</p>}
      </div>
    </div>
  );
}

export function Badge({
  children,
  tone = "slate",
}: {
  children: React.ReactNode;
  tone?: "slate" | "green" | "amber" | "red" | "blue" | "violet";
}) {
  const tones: Record<string, string> = {
    slate: "bg-slate-100 text-slate-700",
    green: "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200/70",
    amber: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200/70",
    red: "bg-red-50 text-red-700 ring-1 ring-inset ring-red-200/70",
    blue: "bg-[#2563EB]/10 text-[#2563EB] ring-1 ring-inset ring-[#2563EB]/20",
    violet: "bg-[#172B4D]/10 text-[#172B4D] ring-1 ring-inset ring-[#172B4D]/15",
  };
  return (
    <span
      className={`inline-flex max-w-full items-center truncate whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${tones[tone]}`}
      title={typeof children === "string" ? children : undefined}
    >
      {children}
    </span>
  );
}

export function EmptyState({ message }: { message: string }) {
  return (
    <p className="rounded-lg border border-dashed border-slate-300 bg-slate-50/60 p-8 text-center text-sm text-slate-500">
      {message}
    </p>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">{children}</p>;
}

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="text-sm font-medium text-[#2563EB] transition hover:text-[#172B4D] hover:underline">
      &larr; {children}
    </Link>
  );
}

export function PageHeader({
  title,
  desc,
  action,
}: {
  title: string;
  desc?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3 border-b border-[#E2E8F0] pb-4">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight text-[#172B4D]">{title}</h1>
        {desc && <p className="mt-1 text-sm text-slate-500">{desc}</p>}
      </div>
      {action}
    </div>
  );
}

/**
 * Tabel data responsif.
 *
 * `table-fixed` dipakai supaya `truncate` pada <td> benar-benar bekerja dan
 * kolom pertama tidak terpotong. Catatan: JANGAN memaksa `overflow-hidden` di
 * semua <td> — Badge memakai whitespace-nowrap sehingga akan terpotong di
 * tengah kata (mis. "HARIAN" -> "ARIAN"). Truncation cukup per-sel.
 */
export function DataTable({
  head,
  children,
  minWidth = 520,
  caption,
}: {
  head: React.ReactNode;
  children: React.ReactNode;
  minWidth?: number;
  caption?: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table
        className="w-full table-fixed text-sm"
        style={{ minWidth }}
      >
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b border-slate-200 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500 [&>th]:whitespace-nowrap [&>th]:px-3 [&>th]:py-2.5 first:[&>th]:pl-0 last:[&>th]:pr-0">
            {head}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 [&>td]:px-3 [&>td]:py-2.5 first:[&>td]:pl-0 last:[&>td]:pr-0">
          {children}
        </tbody>
      </table>
    </div>
  );
}
