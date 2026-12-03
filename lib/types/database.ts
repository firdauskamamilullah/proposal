/**
 * Tipe TypeScript yang selaras 100% dengan skema database Bagian 9 PRD.
 * Nama tabel dan kolom memakai snake_case Bahasa Indonesia.
 * Semua nominal uang bertipe integer rupiah (number / bigint di Postgres).
 */

export type PeranAnggota =
  | "koordinator_departemen"
  | "bph"
  | "bem"
  | "dpm"
  | "kemahasiswaan"
  | "admin";

export type JenisKegiatan =
  | "Seminar/Webinar"
  | "Pelatihan/Workshop"
  | "Kompetisi/Lomba"
  | "Pengabdian Masyarakat"
  | "Kunjungan/Studi Banding"
  | "Sosial"
  | "Lainnya";

export type TipeDokumen = "proposal" | "lpj";
export type StatusDokumen = "draft" | "diajukan" | "revisi" | "disetujui" | "selesai";
export type TahapPersetujuan = "departemen" | "bph" | "bem" | "dpm" | "kemahasiswaan";
export type KelompokPanitia = "pimpinan" | "steering" | "inti" | "sie";
export type JenisJadwal = "persiapan" | "pelaksanaan" | "rundown";
export type TipeRab = "pemasukan" | "pengeluaran";
export type JenisLampiran = "cv_pemateri" | "flyer" | "banner" | "sertifikat";
export type KeputusanPersetujuan = "disetujui" | "revisi";
export type JenisNotifikasi = "revisi_diminta" | "dokumen_diajukan" | "disetujui";

export interface Departemen {
  id: string;
  nama: string;
}

export interface Anggota {
  id: string;
  auth_user_id: string | null;
  departemen_id: string | null;
  nama: string;
  nim: string | null;
  email: string;
  no_hp: string | null;
  prodi: string | null;
  peran: PeranAnggota;
  aktif: boolean;
}

export interface Pejabat {
  id: string;
  kode: string;
  jabatan: string;
  nama: string;
  identitas: string;
  urutan: number;
  wajib_default: boolean;
}

export interface OrganisasiMitra {
  id: string;
  nama: string;
  nama_ketua: string;
  identitas: string;
}

export interface Kegiatan {
  id: string;
  departemen_id: string;
  nama: string;
  tema: string;
  jenis: JenisKegiatan;
  kerja_sama: boolean;
  mitra_id: string | null;
  target_peserta: number;
  ketua_pelaksana_id: string | null;
  periode: string;
  dibuat_oleh: string;
  dibuat_pada: string;
}

export interface IsiDokumenProposal {
  latar_belakang: string;
  tujuan: string[];
  sasaran: string;
}

export interface Dokumen {
  id: string;
  kegiatan_id: string;
  tipe: TipeDokumen;
  versi: number;
  status: StatusDokumen;
  tahap: TahapPersetujuan;
  isi: IsiDokumenProposal;
  tahap_form_terakhir: number;
  diperbarui_pada: string;
}

export interface DokumenVersi {
  id: string;
  dokumen_id: string;
  versi: number;
  snapshot: Record<string, unknown>;
  diajukan_oleh: string;
  diajukan_pada: string;
}

export interface Penandatangan {
  id: string;
  dokumen_id: string;
  jabatan: string;
  nama: string;
  identitas: string;
  wajib: boolean;
  diganti_manual: boolean;
  urutan: number;
}

export interface Panitia {
  id: string;
  kegiatan_id: string;
  anggota_id: string | null;
  nama: string;
  identitas: string;
  prodi: string;
  kelompok: KelompokPanitia;
  sie: string | null;
  jabatan: string;
  urutan: number;
  dapat_sertifikat: boolean;
}

export interface Jadwal {
  id: string;
  kegiatan_id: string;
  jenis: JenisJadwal;
  tanggal: string;
  jam_mulai: string | null;
  jam_selesai: string | null;
  tempat: string | null;
  acara: string;
  keterangan: string | null;
  pj_panitia_id: string | null;
  pj_manual: string | null;
}

/**
 * Total tidak pernah disimpan di database (BR-4), selalu dihitung: jumlah * harga.
 */
export interface RabItem {
  id: string;
  kegiatan_id: string;
  tipe: TipeRab;
  sumber_atau_sie: string;
  kelompok: string | null;
  keterangan: string;
  tanggal: string | null;
  jumlah: number;
  satuan: string;
  harga: number;
  urutan: number;
}

export interface Lampiran {
  id: string;
  kegiatan_id: string;
  jenis: JenisLampiran;
  label: string;
  file_path: string;
  urutan: number;
}

export interface Komentar {
  id: string;
  dokumen_id: string;
  versi: number;
  penulis_id: string;
  bagian: string;
  isi: string;
  selesai: boolean;
  induk_id: string | null;
}

export interface Persetujuan {
  id: string;
  dokumen_id: string;
  versi: number;
  tahap: TahapPersetujuan;
  penyetuju_id: string;
  keputusan: KeputusanPersetujuan;
  waktu: string;
}

export interface RiwayatAktivitas {
  id: string;
  kegiatan_id: string;
  dokumen_id: string | null;
  pelaku_id: string;
  aksi: string;
  detail: Record<string, unknown>;
  waktu: string;
}

export interface Notifikasi {
  id: string;
  penerima_id: string;
  kegiatan_id: string | null;
  jenis: JenisNotifikasi;
  pesan: string;
  dibaca: boolean;
  waktu: string;
}
