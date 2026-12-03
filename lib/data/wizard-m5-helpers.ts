import type {
  Dokumen,
  Jadwal,
  Kegiatan,
  Lampiran,
  Panitia,
  Penandatangan,
  RabItem,
} from "@/lib/types/database";

export interface ItemLinimasa {
  id: string;
  sumber: "persiapan" | "pelaksanaan" | "rundown";
  tanggal: string;
  jamMulai: string | null;
  jamSelesai: string | null;
  judul: string;
  keterangan: string;
}

export const TEMPLATE_PERSIAPAN = [
  { acara: "Pengajuan proposal", keterangan: "Penyerahan berkas proposal ke BPH" },
  { acara: "Rapat progres", keterangan: "Koordinasi kesiapan tiap sie" },
  { acara: "Gladi bersih", keterangan: "Simulasi teknis sebelum hari H" },
  { acara: "Evaluasi", keterangan: "Rapat evaluasi pasca kegiatan" },
  { acara: "Batas pengumpulan LPJ", keterangan: "Pengumpulan laporan dan nota" },
] as const;

export const CONTOH_SIE_PENGELUARAN = [
  "Sie Acara",
  "Sie Konsumsi",
  "Sie Humas & Publikasi",
  "Sie Perlengkapan",
  "Sie Dokumentasi",
  "Sie Kesekretariatan",
] as const;

/**
 * Menyusun Linimasa (Lampiran 1) secara otomatis dari persiapan dan rundown/pelaksanaan,
 * diurutkan kronologis berdasarkan tanggal dan jam mulai (PRD 7.3 Tahap 7).
 */
export function susunLinimasaOtomatis(jadwal: Jadwal[]): ItemLinimasa[] {
  return [...jadwal]
    .filter((j) => Boolean(j.tanggal))
    .map((j) => ({
      id: j.id,
      sumber: j.jenis,
      tanggal: j.tanggal,
      jamMulai: j.jam_mulai,
      jamSelesai: j.jam_selesai,
      judul:
        j.jenis === "pelaksanaan" && !j.acara
          ? "Pelaksanaan Kegiatan"
          : j.acara,
      keterangan:
        j.jenis === "pelaksanaan"
          ? j.tempat ?? ""
          : (j.keterangan ?? ""),
    }))
    .sort((a, b) => {
      const cmpTanggal = a.tanggal.localeCompare(b.tanggal);
      if (cmpTanggal !== 0) return cmpTanggal;
      return (a.jamMulai ?? "00:00").localeCompare(b.jamMulai ?? "00:00");
    });
}

/**
 * Mengembalikan nama acara persiapan yang tanggalnya melewati tanggal hari H paling awal,
 * kecuali Evaluasi dan LPJ (peringatan non-pemblokir sesuai PRD 7.3 Tahap 7).
 */
export function cariPeringatanTanggalPersiapan(
  persiapan: Pick<Jadwal, "acara" | "tanggal">[],
  pelaksanaan: Pick<Jadwal, "tanggal">[],
): string[] {
  const tanggalHariH = pelaksanaan
    .map((p) => p.tanggal)
    .filter(Boolean)
    .sort();
  const hariHPertama = tanggalHariH[0];
  if (!hariHPertama) return [];

  return persiapan
    .filter((p) => {
      if (!p.tanggal || !p.acara.trim()) return false;
      const judul = p.acara.toLowerCase();
      if (judul.includes("evaluasi") || judul.includes("lpj")) return false;
      return p.tanggal > hariHPertama;
    })
    .map((p) => p.acara);
}

export interface ItemPeriksaKelengkapan {
  kode: "informasi" | "tanda_tangan" | "narasi" | "waktu" | "panitia" | "rab" | "rundown" | "lampiran";
  tahap: number;
  label: string;
  lengkap: boolean;
  wajibUntukSubmit: boolean;
  pesan: string;
}

export interface HasilPeriksaProposal {
  daftar: ItemPeriksaKelengkapan[];
  siapSubmit: boolean;
  daftarBlokir: ItemPeriksaKelengkapan[];
  daftarPeringatan: ItemPeriksaKelengkapan[];
}

export interface BulanLinimasa {
  kunci: string; // YYYY-MM
  labelBulan: string; // "Oktober"
}

export interface BarisMatriksLinimasa {
  no: number;
  judul: string;
  bulanKunci: string;
  mingguKe: 1 | 2 | 3 | 4;
  labelTanggal: string; // "5 Okt"
}

const NAMA_BULAN_ID = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

const SINGKATAN_BULAN_ID = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

/**
 * Mengubah daftar linimasa menjadi matriks Bulan × Minggu (1..4) seperti Lampiran 1
 * pada template Proposal Tech to School HIMTEKBI.
 */
export function susunMatriksLinimasa(linimasa: ItemLinimasa[]): {
  daftarBulan: BulanLinimasa[];
  baris: BarisMatriksLinimasa[];
} {
  const petaBulan = new Map<string, BulanLinimasa>();
  const baris: BarisMatriksLinimasa[] = [];

  linimasa.forEach((item, idx) => {
    const bagian = item.tanggal.split("-");
    const tahun = bagian[0] ?? "";
    const bulanIdx = Math.max(0, Math.min(11, Number(bagian[1] ?? "1") - 1));
    const hari = Math.max(1, Number(bagian[2] ?? "1"));
    const kunci = `${tahun}-${String(bulanIdx + 1).padStart(2, "0")}`;

    if (!petaBulan.has(kunci)) {
      petaBulan.set(kunci, {
        kunci,
        labelBulan: NAMA_BULAN_ID[bulanIdx] ?? "-",
      });
    }

    const mingguKe = (Math.min(4, Math.floor((hari - 1) / 7) + 1) as 1 | 2 | 3 | 4);
    baris.push({
      no: idx + 1,
      judul: item.judul || "Kegiatan",
      bulanKunci: kunci,
      mingguKe,
      labelTanggal: `${hari} ${SINGKATAN_BULAN_ID[bulanIdx] ?? ""}`,
    });
  });

  const daftarBulan = [...petaBulan.values()].sort((a, b) =>
    a.kunci.localeCompare(b.kunci),
  );

  return { daftarBulan, baris };
}

/**
 * Daftar periksa kelengkapan otomatis untuk Tahap 9 (Review) & Tahap 10 (Submit).
 * Bagian inti wajib lengkap: Informasi, Tanda Tangan, RAB, Panitia, Rundown (plus Narasi/Waktu).
 * Lampiran hanya berupa peringatan (tidak memblokir).
 */
export function periksaKelengkapanProposal({
  kegiatan,
  dokumen,
  penandatangan,
  panitia,
  jadwal,
  rabitem,
  lampiran,
}: {
  kegiatan: Kegiatan;
  dokumen: Dokumen;
  penandatangan: Penandatangan[];
  panitia: Panitia[];
  jadwal: Jadwal[];
  rabitem: RabItem[];
  lampiran: Lampiran[];
}): HasilPeriksaProposal {
  const infoLengkap =
    kegiatan.nama.trim().length > 0 &&
    kegiatan.tema.trim().length > 0 &&
    (!kegiatan.kerja_sama || Boolean(kegiatan.mitra_id));

  const ttdLengkap =
    Boolean(kegiatan.ketua_pelaksana_id) && penandatangan.length > 0;

  const narasiLengkap =
    (dokumen.isi.latar_belakang ?? "").trim().length > 0 &&
    (dokumen.isi.tujuan ?? []).some((t) => t.trim().length > 0) &&
    (dokumen.isi.sasaran ?? "").trim().length > 0;

  const waktuLengkap = jadwal.some(
    (j) =>
      j.jenis === "pelaksanaan" &&
      Boolean(j.tanggal) &&
      Boolean((j.tempat ?? "").trim()),
  );

  const panitiaLengkap = panitia.some(
    (p) => p.kelompok === "inti" || p.kelompok === "sie",
  );

  const rabLengkap = rabitem.length > 0;

  const rundownLengkap = jadwal.some(
    (j) => j.jenis === "rundown" && j.acara.trim().length > 0,
  );

  const lampiranLengkap = lampiran.length > 0;

  const daftar: ItemPeriksaKelengkapan[] = [
    {
      kode: "informasi",
      tahap: 1,
      label: "Informasi Kegiatan",
      lengkap: infoLengkap,
      wajibUntukSubmit: true,
      pesan: infoLengkap
        ? "Nama, tema, jenis, dan mitra (jika kerja sama) sudah terisi."
        : "Lengkapi nama, tema, dan mitra kegiatan di Tahap 1.",
    },
    {
      kode: "tanda_tangan",
      tahap: 2,
      label: "Persetujuan & Tanda Tangan",
      lengkap: ttdLengkap,
      wajibUntukSubmit: true,
      pesan: ttdLengkap
        ? `${penandatangan.length} penandatangan dan Ketua Pelaksana sudah ditetapkan.`
        : "Pilih Ketua Pelaksana dan pastikan daftar penandatangan terisi di Tahap 2.",
    },
    {
      kode: "narasi",
      tahap: 3,
      label: "Latar Belakang, Tujuan, Sasaran",
      lengkap: narasiLengkap,
      wajibUntukSubmit: true,
      pesan: narasiLengkap
        ? "Latar belakang, tujuan, dan sasaran telah terisi."
        : "Lengkapi latar belakang, minimal 1 tujuan, dan sasaran di Tahap 3.",
    },
    {
      kode: "waktu",
      tahap: 4,
      label: "Waktu & Tempat Pelaksanaan",
      lengkap: waktuLengkap,
      wajibUntukSubmit: true,
      pesan: waktuLengkap
        ? "Minimal 1 jadwal pelaksanaan sudah terisi."
        : "Isi tanggal dan tempat pelaksanaan di Tahap 4.",
    },
    {
      kode: "panitia",
      tahap: 5,
      label: "Susunan Kepanitiaan",
      lengkap: panitiaLengkap,
      wajibUntukSubmit: true,
      pesan: panitiaLengkap
        ? `${panitia.length} anggota panitia tercatat.`
        : "Tambahkan minimal 1 panitia pelaksana di Tahap 5.",
    },
    {
      kode: "rab",
      tahap: 6,
      label: "Rencana Anggaran Biaya (RAB)",
      lengkap: rabLengkap,
      wajibUntukSubmit: true,
      pesan: rabLengkap
        ? `${rabitem.length} baris anggaran telah dicatat.`
        : "Tambahkan minimal 1 baris pemasukan atau pengeluaran di Tahap 6.",
    },
    {
      kode: "rundown",
      tahap: 7,
      label: "Susunan Acara (Rundown Hari H)",
      lengkap: rundownLengkap,
      wajibUntukSubmit: true,
      pesan: rundownLengkap
        ? "Rundown hari H sudah tersedia."
        : "Tambahkan minimal 1 agenda rundown hari H di Tahap 7.",
    },
    {
      kode: "lampiran",
      tahap: 8,
      label: "Lampiran (CV, Flyer, Banner, Sertifikat)",
      lengkap: lampiranLengkap,
      wajibUntukSubmit: false,
      pesan: lampiranLengkap
        ? `${lampiran.length} berkas lampiran terunggah.`
        : "Belum ada berkas lampiran (opsional, tidak memblokir pengajuan).",
    },
  ];

  const daftarBlokir = daftar.filter((d) => d.wajibUntukSubmit && !d.lengkap);
  const daftarPeringatan = daftar.filter(
    (d) => !d.wajibUntukSubmit && !d.lengkap,
  );

  return {
    daftar,
    siapSubmit: daftarBlokir.length === 0,
    daftarBlokir,
    daftarPeringatan,
  };
}
