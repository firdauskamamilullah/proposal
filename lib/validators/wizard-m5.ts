import { z } from "zod";
import { rabItemSkema } from "@/lib/validators/skema";

export const tahap6Skema = z.object({
  rabitem: z.array(
    rabItemSkema.extend({
      id: z.string(),
    }),
  ),
});

export const barisPersiapanSkema = z.object({
  id: z.string(),
  tanggal: z.string().min(1, "Tanggal persiapan wajib diisi."),
  acara: z.string().trim().min(1, "Nama kegiatan persiapan wajib diisi."),
  keterangan: z.string().trim().default(""),
});

export const barisRundownSkema = z.object({
  id: z.string(),
  tanggal: z.string().min(1, "Tanggal rundown wajib dipilih."),
  jam_mulai: z.string().min(1, "Jam mulai wajib diisi."),
  jam_selesai: z.string().min(1, "Jam selesai wajib diisi."),
  acara: z.string().trim().min(1, "Nama acara wajib diisi."),
  pj_panitia_id: z.string().nullable(),
  pj_manual: z.string().trim().nullable(),
});

export const tahap7Skema = z.object({
  persiapan: z.array(barisPersiapanSkema),
  rundown: z.array(barisRundownSkema),
});

export type InputTahap6 = z.infer<typeof tahap6Skema>;
export type InputTahap7 = z.infer<typeof tahap7Skema>;
