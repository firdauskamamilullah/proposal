import { z } from "zod";
import type { PeranAnggota } from "@/lib/types/database";

export const KATA_SANDI_DEFAULT_BARU = "password123";

export const DAFTAR_PERAN_DENGAN_FUNGSI: {
  peran: PeranAnggota;
  label: string;
  perluDepartemen: boolean;
  fungsi: string;
}[] = [
  {
    peran: "koordinator_departemen",
    label: "Koordinator Departemen",
    perluDepartemen: true,
    fungsi:
      "Membuat program kerja departemen, mengisi wizard proposal 10 tahap, mengunggah lampiran/RAB, mengajukan ke BPH, dan memperbaiki revisi.",
  },
  {
    peran: "bph",
    label: "BPH",
    perluDepartemen: false,
    fungsi:
      "Melihat semua program kerja himpunan, meninjau proposal, memberi komentar revisi, serta melengkapi bagian Pimpinan & Steering Committee.",
  },
  {
    peran: "bem",
    label: "BEM",
    perluDepartemen: false,
    fungsi:
      "Meninjau dan memberikan persetujuan atau catatan revisi ketika proposal berada pada tahap BEM.",
  },
  {
    peran: "dpm",
    label: "DPM",
    perluDepartemen: false,
    fungsi:
      "Meninjau dan memberikan persetujuan atau catatan revisi ketika proposal berada pada tahap DPM.",
  },
  {
    peran: "kemahasiswaan",
    label: "Kemahasiswaan",
    perluDepartemen: false,
    fungsi:
      "Meninjau dan memberikan persetujuan akhir kampus atau catatan revisi ketika proposal berada pada tahap Kemahasiswaan.",
  },
  {
    peran: "admin",
    label: "Admin",
    perluDepartemen: false,
    fungsi:
      "Mengelola akun pengguna seluruh peran serta data master himpunan (departemen, pejabat, dan mitra).",
  },
];

const enumPeran = z.enum([
  "koordinator_departemen",
  "bph",
  "bem",
  "dpm",
  "kemahasiswaan",
  "admin",
]);

const bidangProfilDasar = {
  nama: z
    .string()
    .trim()
    .min(2, "Nama lengkap minimal 2 karakter.")
    .max(100, "Nama terlalu panjang."),
  nim: z
    .string()
    .trim()
    .max(30, "NIM/NUPTK maksimal 30 karakter.")
    .optional()
    .default(""),
  prodi: z
    .string()
    .trim()
    .max(80, "Nama prodi maksimal 80 karakter.")
    .optional()
    .default(""),
  no_hp: z
    .string()
    .trim()
    .max(20, "Nomor HP maksimal 20 karakter.")
    .optional()
    .default(""),
  peran: enumPeran,
  departemen_id: z.string().trim().nullable().optional().default(null),
};

export const tambahPenggunaSkema = z
  .object({
    ...bidangProfilDasar,
    email: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, "Email wajib diisi.")
      .email("Format email tidak valid."),
  })
  .superRefine((val, ctx) => {
    if (val.peran === "koordinator_departemen" && !val.departemen_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["departemen_id"],
        message: "Departemen wajib dipilih untuk peran Koordinator Departemen.",
      });
    }
  });

export const editPenggunaSkema = z
  .object({
    id: z.string().trim().min(1, "ID pengguna tidak valid."),
    ...bidangProfilDasar,
  })
  .superRefine((val, ctx) => {
    if (val.peran === "koordinator_departemen" && !val.departemen_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["departemen_id"],
        message: "Departemen wajib dipilih untuk peran Koordinator Departemen.",
      });
    }
  });

export const ubahKataSandiSkema = z
  .object({
    kataSandiLama: z
      .string()
      .min(6, "Kata sandi saat ini minimal 6 karakter."),
    kataSandiBaru: z
      .string()
      .min(6, "Kata sandi baru minimal 6 karakter.")
      .max(72, "Kata sandi baru maksimal 72 karakter."),
    konfirmasiKataSandi: z
      .string()
      .min(1, "Konfirmasi kata sandi wajib diisi."),
  })
  .superRefine((val, ctx) => {
    if (val.kataSandiBaru !== val.konfirmasiKataSandi) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["konfirmasiKataSandi"],
        message: "Konfirmasi kata sandi baru tidak cocok.",
      });
    }
    if (val.kataSandiBaru === val.kataSandiLama) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["kataSandiBaru"],
        message: "Kata sandi baru harus berbeda dari kata sandi saat ini.",
      });
    }
  });

export type InputTambahPengguna = z.input<typeof tambahPenggunaSkema>;
export type InputEditPengguna = z.input<typeof editPenggunaSkema>;
export type InputUbahKataSandi = z.input<typeof ubahKataSandiSkema>;
