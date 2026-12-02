import Image from "next/image";
import Link from "next/link";
import { BRAND } from "@/lib/brand";
import LoginForm from "./login-form";
import { SchoolLogo } from "@/components/SchoolLogo";

export default function LoginPage() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#172B4D] px-4 py-12">
      <Image
        src="/cn-event-1.jpg"
        alt={`Suasana kegiatan ${BRAND.schoolName}`}
        fill
        priority
        className="object-cover object-center"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[#172B4D]/65 backdrop-blur-[2px]"
      />

      <Link
        href="/"
        className="absolute right-4 top-4 z-10 rounded-lg border border-[#E2E8F0] bg-white/95 px-4 py-2 text-xs font-semibold text-[#172B4D] shadow-sm transition hover:bg-white sm:right-8 sm:top-8"
      >
        &larr; Kembali
      </Link>

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white/95 p-8 shadow-2xl backdrop-blur-md sm:p-10">
        <div className="flex justify-center">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#E2E8F0] bg-[#F5F7FA] p-2">
            <SchoolLogo size={48} priority />
          </div>
        </div>

        <h1 className="mt-4 text-center text-2xl font-bold tracking-tight text-[#172B4D]">
          Masuk ke Portal
        </h1>
        <p className="mt-1 text-center text-sm text-slate-500">
          {BRAND.short} &mdash; {BRAND.schoolName}
        </p>

        <LoginForm />
      </div>
    </main>
  );
}
