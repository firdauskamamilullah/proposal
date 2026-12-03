import type {
  JenisKegiatan,
  StatusDokumen,
  TahapPersetujuan,
} from "@/lib/types/database";

export interface RingkasanProkerItem {
  kegiatanId: string;
  dokumenId: string;
  departemenId: string;
  departemenNama: string;
  nama: string;
  tema: string;
  jenis: JenisKegiatan;
  kerjaSama: boolean;
  status: StatusDokumen;
  tahap: TahapPersetujuan;
  versi: number;
  tahapFormTerakhir: number;
  diperbaruiPada: string;
  komentarBelumSelesai: number;
}

export interface RingkasanKartuDashboard {
  draft: number;
  menungguBph: number;
  perluRevisi: number;
  komentarBelumSelesai: number;
  selesai: number;
}

export type FilterStatusDashboard =
  | "semua"
  | "draft"
  | "menunggu_bph"
  | "revisi"
  | "selesai";

export function hitungRingkasanProker(
  daftar: RingkasanProkerItem[],
): RingkasanKartuDashboard {
  let draft = 0;
  let menungguBph = 0;
  let perluRevisi = 0;
  let komentarBelumSelesai = 0;
  let selesai = 0;

  for (const item of daftar) {
    if (item.status === "draft") {
      draft += 1;
    } else if (item.status === "diajukan") {
      menungguBph += 1;
    } else if (item.status === "revisi") {
      perluRevisi += 1;
      komentarBelumSelesai += item.komentarBelumSelesai;
    } else if (item.status === "disetujui" || item.status === "selesai") {
      selesai += 1;
    }
  }

  return {
    draft,
    menungguBph,
    perluRevisi,
    komentarBelumSelesai,
    selesai,
  };
}

export function saringDaftarProker(
  daftar: RingkasanProkerItem[],
  {
    status,
    kataKunci,
  }: {
    status: FilterStatusDashboard;
    kataKunci: string;
  },
): RingkasanProkerItem[] {
  const q = kataKunci.trim().toLowerCase();

  return daftar.filter((item) => {
    if (status === "draft" && item.status !== "draft") return false;
    if (status === "menunggu_bph" && item.status !== "diajukan") return false;
    if (status === "revisi" && item.status !== "revisi") return false;
    if (
      status === "selesai" &&
      item.status !== "selesai" &&
      item.status !== "disetujui"
    ) {
      return false;
    }
    if (q) {
      const cocokNama = item.nama.toLowerCase().includes(q);
      const cocokTema = item.tema.toLowerCase().includes(q);
      const cocokJenis = item.jenis.toLowerCase().includes(q);
      if (!cocokNama && !cocokTema && !cocokJenis) return false;
    }
    return true;
  });
}
