import { z } from "zod";

export const BAGIAN_KOMENTAR = [
  "Tahap 1 · Informasi Kegiatan",
  "Tahap 2 · Persetujuan & TTD",
  "Tahap 3 · Latar Belakang & Tujuan",
  "Tahap 4 · Waktu Pelaksanaan",
  "Tahap 5 · Susunan Kepanitiaan",
  "Tahap 6 · RAB",
  "Tahap 7 · Susunan Acara",
  "Tahap 8 · Lampiran",
  "Umum",
] as const;

export const balasKomentarSkema = z.object({
  dokumenId: z.string().uuid("Dokumen tidak valid."),
  indukId: z.string().uuid("Komentar induk tidak valid."),
  isi: z
    .string()
    .trim()
    .min(1, "Isi balasan wajib diisi.")
    .max(1000, "Balasan maksimal 1000 karakter."),
});

export const simulasiRevisiSkema = z.object({
  kegiatanId: z.string().uuid("Pilih kegiatan yang valid."),
  bagian: z.string().trim().min(1, "Pilih bagian yang dikomentari."),
  isi: z
    .string()
    .trim()
    .min(3, "Komentar revisi minimal 3 karakter.")
    .max(1500, "Komentar maksimal 1500 karakter."),
});

export const simulasiKeputusanSkema = z.object({
  kegiatanId: z.string().uuid("Pilih kegiatan yang valid."),
  keputusan: z.enum(["disetujui", "revisi"]),
  bagian: z.string().trim().optional(),
  isi: z.string().trim().optional(),
});
