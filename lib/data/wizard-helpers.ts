import type {
  Anggota,
  Dokumen,
  Jadwal,
  Kegiatan,
  Komentar,
  Lampiran,
  OrganisasiMitra,
  Panitia,
  Pejabat,
  Penandatangan,
  RabItem,
} from "@/lib/types/database";

export interface DataWizardProposal {
  kegiatan: Kegiatan;
  departemenNama: string;
  dokumen: Dokumen;
  penandatangan: Penandatangan[];
  panitia: Panitia[];
  jadwal: Jadwal[];
  rabitem: RabItem[];
  lampiran: Lampiran[];
  komentar: Komentar[];
  daftarAnggota: Pick<Anggota, "id" | "nama" | "nim" | "prodi" | "peran" | "departemen_id">[];
  daftarPejabat: Pejabat[];
  daftarMitra: OrganisasiMitra[];
  bisaEdit: boolean;
}

export const DAFTAR_TAHAP_WIZARD = [
  { nomor: 1, judul: "Info & Pengesahan" },
  { nomor: 2, judul: "Narasi & Waktu" },
  { nomor: 3, judul: "Panitia & RAB" },
  { nomor: 4, judul: "Acara & Lampiran" },
  { nomor: 5, judul: "Pratinjau & Ajukan" },
] as const;

/**
 * Mengubah nilai tahap tersimpan (termasuk format lama 1–10) menjadi rentang baru 1–5.
 */
export function normalisasiTahapWizard(tahap: number): number {
  if (!Number.isFinite(tahap) || tahap <= 1) return 1;
  if (tahap > 5) return Math.min(5, Math.ceil(tahap / 2));
  return Math.floor(tahap);
}

export const CONTOH_SIE_PANITIA = [
  "Sie Acara",
  "Sie Konsumsi",
  "Sie Humas & Publikasi",
  "Sie Perlengkapan",
  "Sie Dokumentasi",
  "Sie Kesekretariatan",
] as const;

/**
 * Menghitung jumlah kata pada teks editor Latar Belakang.
 */
export function hitungKataTeks(teks: string): number {
  const bersih = teks
    .replace(/[*_`>#-]/g, " ")
    .trim();
  if (!bersih) return 0;
  return bersih.split(/\s+/).filter(Boolean).length;
}

/**
 * Menghasilkan daftar penandatangan bawaan dari tabel pejabat & mitra (PRD 7.3 Tahap 2).
 */
export function susunPenandatanganOtomatis({
  dokumenId,
  daftarPejabat,
  sertakanDekan,
  kerjaSama,
  mitra,
  ketuaPelaksana,
  existing,
}: {
  dokumenId: string;
  daftarPejabat: Pejabat[];
  sertakanDekan: boolean;
  kerjaSama: boolean;
  mitra: OrganisasiMitra | null;
  ketuaPelaksana: Pick<Anggota, "nama" | "nim"> | null;
  existing: Penandatangan[];
}): Penandatangan[] {
  const petaManual = new Map<string, Penandatangan>();
  for (const row of existing) {
    if (row.diganti_manual) {
      petaManual.set(row.jabatan.toLowerCase(), row);
    }
  }

  const hasil: Penandatangan[] = [];
  let urutan = 1;

  // 1. Ketua Pelaksana
  if (ketuaPelaksana) {
    const manual = petaManual.get("ketua pelaksana");
    hasil.push(
      manual
        ? { ...manual, urutan: urutan++ }
        : {
            id: existing.find((e) => e.jabatan === "Ketua Pelaksana")?.id ?? `ttd-ketua-${urutan}`,
            dokumen_id: dokumenId,
            jabatan: "Ketua Pelaksana",
            nama: ketuaPelaksana.nama,
            identitas: ketuaPelaksana.nim ? `NIM. ${ketuaPelaksana.nim}` : "",
            wajib: true,
            diganti_manual: false,
            urutan: urutan++,
          },
    );
  }

  // 2. Pejabat dari tabel pejabat (termasuk Dekan opsional)
  const pejabatTerurut = [...daftarPejabat].sort((a, b) => a.urutan - b.urutan);
  for (const p of pejabatTerurut) {
    if (p.kode === "dekan" && !sertakanDekan) continue;
    if (p.kode !== "dekan" && !p.wajib_default) continue;

    const manual = petaManual.get(p.jabatan.toLowerCase());
    hasil.push(
      manual
        ? { ...manual, urutan: urutan++ }
        : {
            id: existing.find((e) => e.jabatan === p.jabatan)?.id ?? `ttd-${p.kode}`,
            dokumen_id: dokumenId,
            jabatan: p.jabatan,
            nama: p.nama,
            identitas: p.identitas,
            wajib: p.kode !== "dekan",
            diganti_manual: false,
            urutan: urutan++,
          },
    );
  }

  // 3. Ketua organisasi mitra bila kerja sama (opsional, dapat dihapus)
  if (kerjaSama && mitra) {
    const jabatanMitra = `Ketua ${mitra.nama}`;
    const manual = petaManual.get(jabatanMitra.toLowerCase());
    hasil.push(
      manual
        ? { ...manual, wajib: false, urutan: urutan++ }
        : {
            id: existing.find((e) => e.jabatan === jabatanMitra)?.id ?? "ttd-mitra",
            dokumen_id: dokumenId,
            jabatan: jabatanMitra,
            nama: mitra.nama_ketua,
            identitas: mitra.identitas,
            wajib: false,
            diganti_manual: false,
            urutan: urutan++,
          },
    );
  }

  return hasil;
}

/**
 * Mengurutkan panitia sesuai urutan baku PRD 7.3 Tahap 5:
 * Pimpinan -> Ketua Pelaksana -> Steering HIMTEKBI -> Steering DPM ->
 * Sekretaris -> Bendahara -> Sie (Koordinator sebelum Anggota).
 */
export function urutkanPanitiaBaku(daftar: Panitia[]): Panitia[] {
  const prioritas = (p: Panitia): number => {
    if (p.kelompok === "pimpinan") return 1;
    const jab = p.jabatan.toLowerCase();
    if (jab.includes("ketua pelaksana")) return 2;
    if (p.kelompok === "steering") {
      if (jab.includes("himtekbi")) return 3;
      if (jab.includes("dpm")) return 4;
      return 5;
    }
    if (jab.includes("sekretaris")) return 6;
    if (jab.includes("bendahara")) return 7;
    if (p.kelompok === "inti") return 8;
    return 9;
  };

  return [...daftar]
    .sort((a, b) => {
      const pa = prioritas(a);
      const pb = prioritas(b);
      if (pa !== pb) return pa - pb;
      if (a.kelompok === "sie" && b.kelompok === "sie") {
        const sieA = (a.sie ?? "").toLowerCase();
        const sieB = (b.sie ?? "").toLowerCase();
        if (sieA !== sieB) return sieA.localeCompare(sieB, "id");
        const koA = a.jabatan.toLowerCase().includes("koordinator") ? 0 : 1;
        const koB = b.jabatan.toLowerCase().includes("koordinator") ? 0 : 1;
        if (koA !== koB) return koA - koB;
      }
      return a.urutan - b.urutan;
    })
    .map((item, idx) => ({ ...item, urutan: idx + 1 }));
}

/**
 * Mendeteksi nama / anggota_id yang tercatat ganda di susunan panitia (peringatan non-pemblokir).
 */
export function cariDuplikatPanitia(daftar: Panitia[]): string[] {
  const hitung = new Map<string, { label: string; jumlah: number }>();

  for (const p of daftar) {
    const namaNormal = p.nama.trim().toLowerCase();
    if (!namaNormal) continue;
    const kunci = p.anggota_id ? `id:${p.anggota_id}` : `nama:${namaNormal}`;
    const saat = hitung.get(kunci);
    if (saat) {
      saat.jumlah += 1;
    } else {
      hitung.set(kunci, { label: p.nama.trim(), jumlah: 1 });
    }
  }

  return [...hitung.values()]
    .filter((x) => x.jumlah > 1)
    .map((x) => x.label);
}
