import type { Role } from "@/lib/prisma";

export type NavItem = {
  href: string;
  label: string;
  icon: string;
  roles: Role[];
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: "LayoutDashboard", roles: ["ADMIN", "GURU", "SISWA", "KEPSEK", "KURIKULUM"] },
  { href: "/tugas", label: "Tugas & Pengumpulan", icon: "ClipboardList", roles: ["GURU", "SISWA"] },
  { href: "/materi", label: "Materi", icon: "BookOpen", roles: ["GURU", "SISWA"] },
  { href: "/kuis", label: "Kuis", icon: "ListChecks", roles: ["GURU", "SISWA"] },
  { href: "/asesmen", label: "Asesmen & Ujian", icon: "ClipboardCheck", roles: ["GURU", "SISWA"] },
  { href: "/nilai", label: "Penilaian", icon: "GraduationCap", roles: ["GURU", "SISWA", "KEPSEK", "KURIKULUM"] },
  { href: "/jadwal", label: "Jadwal Mengajar", icon: "CalendarDays", roles: ["GURU", "SISWA"] },
  { href: "/kelas", label: "Data Kelas", icon: "School", roles: ["ADMIN", "GURU", "SISWA"] },
  { href: "/mapel", label: "Mata Pelajaran", icon: "BookOpen", roles: ["ADMIN", "GURU"] },
  { href: "/pengguna", label: "Manajemen Pengguna", icon: "Users", roles: ["ADMIN", "KEPSEK", "KURIKULUM"] },
  { href: "/unduh-data", label: "Unduh Data", icon: "Download", roles: ["ADMIN", "KEPSEK", "KURIKULUM"] },
  { href: "/laporan", label: "Laporan & Statistik", icon: "BarChart3", roles: ["ADMIN"] },
  { href: "/pengumuman", label: "Pengumuman", icon: "Megaphone", roles: ["GURU", "SISWA"] },
  { href: "/profil", label: "Profil Saya", icon: "UserCircle", roles: ["ADMIN", "GURU", "SISWA", "KEPSEK", "KURIKULUM"] },
];

export function navFor(role: Role) {
  const isPimpinan = role === "KEPSEK" || role === "KURIKULUM";
  return NAV_ITEMS.filter((i) => i.roles.includes(role)).map((i) => {
    if (!isPimpinan) return i;
    if (i.href === "/nilai") return { ...i, label: "Generate Nilai" };
    if (i.href === "/pengguna") return { ...i, label: "Data Guru" };
    return i;
  });
}
