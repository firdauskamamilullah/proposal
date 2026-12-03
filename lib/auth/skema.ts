import { z } from "zod";
import type { PeranAnggota } from "@/lib/types/database";

export const NAMA_COOKIE_DEMO = "himtekbi_demo_sesi";

export const loginSkema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .email("Format email tidak valid."),
  kataSandi: z
    .string()
    .min(6, "Kata sandi minimal 6 karakter."),
});

export const lupaPasswordSkema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email wajib diisi.")
    .email("Format email tidak valid."),
});

export type InputLogin = z.infer<typeof loginSkema>;
export type InputLupaPassword = z.infer<typeof lupaPasswordSkema>;

export interface SesiPengguna {
  anggotaId: string;
  authUserId: string | null;
  nama: string;
  email: string;
  peran: PeranAnggota;
  departemenId: string | null;
  departemenNama: string | null;
  modeDemo: boolean;
}

export const AKUN_DEMO_CONTOH: SesiPengguna[] = [
  {
    anggotaId: "40000000-0000-4000-8000-000000000003",
    authUserId: null,
    nama: "Nadia Kusuma",
    email: "ristek@himtekbi.contoh",
    peran: "koordinator_departemen",
    departemenId: "10000000-0000-4000-8000-000000000001",
    departemenNama: "Riset dan Teknologi (Ristek)",
    modeDemo: true,
  },
  {
    anggotaId: "40000000-0000-4000-8000-000000000004",
    authUserId: null,
    nama: "Fajar Ramadhan",
    email: "psdm@himtekbi.contoh",
    peran: "koordinator_departemen",
    departemenId: "10000000-0000-4000-8000-000000000002",
    departemenNama: "Pengembangan Sumber Daya Mahasiswa (PSDM)",
    modeDemo: true,
  },
  {
    anggotaId: "40000000-0000-4000-8000-000000000002",
    authUserId: null,
    nama: "Ketua HIMTEKBI (BPH)",
    email: "ketua@himtekbi.contoh",
    peran: "bph",
    departemenId: null,
    departemenNama: "Badan Pengurus Harian",
    modeDemo: true,
  },
  {
    anggotaId: "40000000-0000-4000-8000-000000000001",
    authUserId: null,
    nama: "Admin HIMTEKBI",
    email: "admin@himtekbi.contoh",
    peran: "admin",
    departemenId: null,
    departemenNama: "Administrator",
    modeDemo: true,
  },
];

export function labelPeran(peran: PeranAnggota): string {
  switch (peran) {
    case "koordinator_departemen":
      return "Koordinator Departemen";
    case "bph":
      return "BPH";
    case "bem":
      return "BEM";
    case "dpm":
      return "DPM";
    case "kemahasiswaan":
      return "Kemahasiswaan";
    case "admin":
      return "Admin";
  }
}

export function ruteBerandaUntukPeran(peran: PeranAnggota): string {
  // Fase 1 berfokus pada Dashboard Departemen (/dashboard) untuk semua akun yang masuk.
  switch (peran) {
    case "koordinator_departemen":
    case "bph":
    case "bem":
    case "dpm":
    case "kemahasiswaan":
    case "admin":
      return "/dashboard";
  }
}

export function cariAkunDemoDenganEmail(email: string): SesiPengguna | null {
  const normal = email.trim().toLowerCase();
  return AKUN_DEMO_CONTOH.find((akun) => akun.email.toLowerCase() === normal) ?? null;
}
