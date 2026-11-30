import Image from "next/image";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import LoginForm from "./login-form";
import { SchoolLogo } from "@/components/SchoolLogo";

export default function LoginPage() {
  return (
    <main className="grid min-h-screen bg-[#F5F7FA] lg:grid-cols-2">
      {/* Panel kiri: foto sekolah & identitas (desktop) */}
      <div className="relative hidden overflow-hidden bg-[#172B4D] lg:flex lg:flex-col lg:justify-between lg:p-10">
        <Image
          src="/cn-event-1.jpg"
          alt={`Suasana kegiatan ${BRAND.schoolName}`}
          fill
          priority
          className="object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#172B4D]/95 via-[#172B4D]/55 to-[#172B4D]/40"
        />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/95 p-1.5 shadow-sm">
            <SchoolLogo size={32} priority />
          </div>
          <div className="text-white">
            <p className="text-sm font-semibold tracking-tight">{BRAND.short}</p>
            <p className="text-xs text-slate-200">{BRAND.schoolName}</p>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-3 text-white">
          <span className="inline-block rounded-full border border-[#60A5FA]/40 bg-[#243B5A]/70 px-3 py-1 text-[11px] font-medium text-[#60A5FA] backdrop-blur-sm">
            Portal Pembelajaran Digital
          </span>
          <h2 className="text-3xl font-bold leading-tight tracking-tight">
            Belajar, mengajar, dan memantau progres dalam satu portal.
          </h2>
          <p className="text-sm leading-relaxed text-slate-200">
            {BRAND.description}
          </p>
        </div>
      </div>

      {/* Panel kanan: form login */}
      <div className="relative flex flex-col items-center justify-center px-4 py-12 sm:px-8">
        <Link
          href="/"
          className="absolute right-4 top-4 rounded-lg border border-[#E2E8F0] bg-white px-4 py-2 text-xs font-semibold text-[#172B4D] shadow-sm transition hover:bg-slate-50 sm:right-8 sm:top-8"
        >
          &larr; Kembali
        </Link>

        <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-8 shadow-[0_2px_10px_rgba(23,43,77,0.06)] sm:p-10">
          <div className="flex justify-center lg:hidden">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#E2E8F0] bg-[#F5F7FA] p-2">
              <SchoolLogo size={48} priority />
            </div>
          </div>

          <h1 className="mt-4 text-center text-2xl font-bold tracking-tight text-[#172B4D] lg:mt-0 lg:text-left">
            Masuk ke Akun
          </h1>
          <p className="mt-1 text-center text-sm text-slate-500 lg:text-left">
            Gunakan email dan password sekolah Anda.
          </p>

          <LoginForm />
        </div>
      </div>
    </main>
  );
}
