import { z } from "zod";
import { hitungTotalItemRab } from "@/lib/format/indonesia";
import type { RabItem } from "@/lib/types/database";

export const JENIS_KEGIATAN = [
  "Seminar/Webinar",
  "Pelatihan/Workshop",
  "Kompetisi/Lomba",
  "Pengabdian Masyarakat",
  "Kunjungan/Studi Banding",
  "Sosial",
  "Lainnya",
] as const;

export const SUMBER_PEMASUKAN = [
  "HTM Peserta",
  "Dana Kampus",
  "Sponsor",
  "Kas Hima",
  "Dana Mitra",
  "Lainnya",
] as const;

export const UKURAN_MAKSIMAL_BERKAS_BYTE = 5 * 1024 * 1024; // 5 MB (BR-10)
export const TIPE_MIME_DIIZINKAN = ["image/jpeg", "image/png", "application/pdf"] as const;

export const kegiatanSkema = z
  .object({
    nama: z.string().trim().min(1, "Nama kegiatan wajib diisi."),
    tema: z.string().trim().min(1, "Tema kegiatan wajib diisi."),
    jenis: z.enum(JENIS_KEGIATAN, {
      error: "Pilih jenis kegiatan yang valid.",
    }),
    kerja_sama: z.boolean(),
    mitra_id: z.string().uuid("Pilih organisasi mitra yang valid.").nullable(),
    target_peserta: z
      .number()
      .int("Perkiraan jumlah peserta harus bilangan bulat.")
      .nonnegative("Perkiraan jumlah peserta tidak boleh negatif.")
      .default(0),
    periode: z.string().trim().default(""),
  })
  .superRefine((data, ctx) => {
    if (data.kerja_sama && !data.mitra_id) {
      ctx.addIssue({
        code: "custom",
        path: ["mitra_id"],
        message: "Organisasi mitra wajib dipilih untuk kegiatan kerja sama.",
      });
    }
  });

export const isiDokumenSkema = z.object({
  latar_belakang: z.string().trim().min(1, "Latar belakang wajib diisi."),
  tujuan: z
    .array(z.string().trim().min(1, "Poin tujuan tidak boleh kosong."))
    .min(1, "Minimal harus ada satu poin tujuan."),
  sasaran: z.string().trim().min(1, "Sasaran kegiatan wajib diisi."),
});

export const rabItemSkema = z.object({
  tipe: z.enum(["pemasukan", "pengeluaran"]),
  sumber_atau_sie: z.string().trim().min(1, "Sumber dana atau sie wajib diisi."),
  kelompok: z.string().trim().nullable().optional(),
  keterangan: z.string().trim().min(1, "Keterangan item wajib diisi."),
  tanggal: z.string().nullable().optional(),
  jumlah: z
    .number()
    .int("Jumlah harus berupa bilangan bulat.")
    .nonnegative("Jumlah tidak boleh negatif."),
  satuan: z.string().trim().min(1, "Satuan wajib diisi."),
  harga: z
    .number()
    .int("Nominal rupiah harus bilangan bulat (tanpa desimal).")
    .nonnegative("Nominal rupiah tidak boleh negatif."),
  urutan: z.number().int().nonnegative().default(0),
});

export const berkasUnggahanSkema = z.object({
  nama: z.string().min(1, "Nama berkas wajib ada."),
  tipeMime: z.enum(TIPE_MIME_DIIZINKAN, {
    error: "Berkas harus berformat JPG, PNG, atau PDF.",
  }),
  ukuranByte: z
    .number()
    .int()
    .positive("Berkas tidak boleh kosong.")
    .max(UKURAN_MAKSIMAL_BERKAS_BYTE, "Ukuran berkas maksimal 5 MB."),
});

export interface RingkasanRab {
  totalPemasukan: number;
  totalPengeluaran: number;
  sisaDana: number;
}

/**
 * Menghitung total pemasukan, total pengeluaran, dan sisa dana secara dinamis (BR-4).
 */
export function hitungRingkasanRab(
  items: Pick<RabItem, "tipe" | "jumlah" | "harga">[],
): RingkasanRab {
  let totalPemasukan = 0;
  let totalPengeluaran = 0;

  for (const item of items) {
    const subtotal = hitungTotalItemRab(item.jumlah, item.harga);
    if (item.tipe === "pemasukan") {
      totalPemasukan += subtotal;
    } else {
      totalPengeluaran += subtotal;
    }
  }

  return {
    totalPemasukan,
    totalPengeluaran,
    sisaDana: totalPemasukan - totalPengeluaran,
  };
}
