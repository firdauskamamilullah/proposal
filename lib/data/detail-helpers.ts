import type { StatusDokumen, TahapPersetujuan } from "@/lib/types/database";

export interface LangkahStatus7 {
  urutan: number;
  kode: string;
  label: string;
}

export const LANGKAH_STATUS_7: LangkahStatus7[] = [
  { urutan: 1, kode: "departemen", label: "Departemen" },
  { urutan: 2, kode: "bph", label: "BPH" },
  { urutan: 3, kode: "bem", label: "BEM" },
  { urutan: 4, kode: "dpm", label: "DPM" },
  { urutan: 5, kode: "kemahasiswaan", label: "Kemahasiswaan" },
  { urutan: 6, kode: "cetak_ttd", label: "Cetak & TTD" },
  { urutan: 7, kode: "arsip", label: "Arsip" },
];

/**
 * Mengembalikan indeks langkah aktif (1..7) untuk Stepper Pelacakan Status (PRD 7.4).
 */
export function hitungLangkahAktifStatus(
  status: StatusDokumen,
  tahap: TahapPersetujuan,
): number {
  if (status === "selesai") return 7;
  if (status === "disetujui") return 6;
  if (status === "draft" || status === "revisi") return 1;

  switch (tahap) {
    case "departemen":
      return 1;
    case "bph":
      return 2;
    case "bem":
      return 3;
    case "dpm":
      return 4;
    case "kemahasiswaan":
      return 5;
  }
}

export function labelAksiAktivitas(aksi: string): string {
  switch (aksi) {
    case "membuat_proker":
      return "Membuat proker baru";
    case "mengajukan_proposal":
      return "Mengajukan proposal ke BPH";
    case "mengajukan_ulang":
      return "Mengajukan ulang proposal setelah revisi";
    case "meminta_revisi":
      return "Meminta revisi proposal";
    case "menyetujui_proposal":
      return "Menyetujui proposal";
    case "balas_komentar":
      return "Membalas komentar revisi";
    case "tandai_komentar":
      return "Memperbarui status komentar";
    default:
      return aksi.replace(/_/g, " ");
  }
}
