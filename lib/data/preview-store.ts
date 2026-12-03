import fs from "node:fs";
import path from "node:path";
import type {
  Anggota,
  Departemen,
  Dokumen,
  DokumenVersi,
  Jadwal,
  Kegiatan,
  Komentar,
  Lampiran,
  Notifikasi,
  OrganisasiMitra,
  Panitia,
  Pejabat,
  Penandatangan,
  Persetujuan,
  RabItem,
  RiwayatAktivitas,
} from "@/lib/types/database";

export interface PreviewDatabase {
  departemen: Departemen[];
  anggota: Anggota[];
  pejabat: Pejabat[];
  organisasi_mitra: OrganisasiMitra[];
  kegiatan: Kegiatan[];
  dokumen: Dokumen[];
  dokumen_versi: DokumenVersi[];
  penandatangan: Penandatangan[];
  panitia: Panitia[];
  jadwal: Jadwal[];
  rabitem: RabItem[];
  lampiran: Lampiran[];
  komentar: Komentar[];
  persetujuan: Persetujuan[];
  riwayat_aktivitas: RiwayatAktivitas[];
  notifikasi: Notifikasi[];
  /** Peta email -> kata sandi khusus mode pratinjau lokal (non-produksi). */
  kata_sandi_demo?: Record<string, string>;
}

function lokasiBerkasPreview(): string {
  return path.join(process.cwd(), ".next", "himtekbi-preview-store.json");
}

function buatDataAwalPreview(): PreviewDatabase {
  const keg1 = "50000000-0000-4000-8000-000000000001";
  const keg2 = "50000000-0000-4000-8000-000000000002";
  const keg3 = "50000000-0000-4000-8000-000000000003";

  const dok1 = "60000000-0000-4000-8000-000000000001";
  const dok2 = "60000000-0000-4000-8000-000000000002";
  const dok3 = "60000000-0000-4000-8000-000000000003";

  const deptRistek = "10000000-0000-4000-8000-000000000001";
  const koordRistek = "40000000-0000-4000-8000-000000000003";
  const bphId = "40000000-0000-4000-8000-000000000002";

  return {
    departemen: [
      { id: deptRistek, nama: "Riset dan Teknologi (Ristek)" },
      { id: "10000000-0000-4000-8000-000000000002", nama: "Pengembangan Sumber Daya Mahasiswa (PSDM)" },
      { id: "10000000-0000-4000-8000-000000000003", nama: "Komunikasi dan Informasi (Kominfo)" },
      { id: "10000000-0000-4000-8000-000000000004", nama: "Sosial Masyarakat (Sosmas)" },
      { id: "10000000-0000-4000-8000-000000000005", nama: "Kewirausahaan" },
    ],
    pejabat: [
      { id: "20000000-0000-4000-8000-000000000001", kode: "ketua_himtekbi", jabatan: "Ketua HIMTEKBI", nama: "Contoh Ketua HIMTEKBI", identitas: "NIM. 230101001", urutan: 2, wajib_default: true },
      { id: "20000000-0000-4000-8000-000000000002", kode: "ketua_bem", jabatan: "Ketua BEM", nama: "Contoh Ketua BEM", identitas: "NIM. 220101010", urutan: 3, wajib_default: true },
      { id: "20000000-0000-4000-8000-000000000003", kode: "ketua_dpm", jabatan: "Ketua DPM", nama: "Contoh Ketua DPM", identitas: "NIM. 220101015", urutan: 4, wajib_default: true },
      { id: "20000000-0000-4000-8000-000000000004", kode: "kemahasiswaan", jabatan: "Kepala Bagian Kemahasiswaan", nama: "Contoh Kabag Kemahasiswaan, M.Pd.", identitas: "NUPTK. 198501012015041001", urutan: 5, wajib_default: true },
      { id: "20000000-0000-4000-8000-000000000005", kode: "dekan", jabatan: "Dekan Fakultas Teknologi dan Bisnis", nama: "Contoh Dekan Fakultas, M.Kom.", identitas: "NUPTK. 197805122008011002", urutan: 6, wajib_default: false },
      { id: "20000000-0000-4000-8000-000000000006", kode: "wakil_rektor", jabatan: "Wakil Rektor", nama: "Contoh Wakil Rektor, M.Si.", identitas: "NUPTK. 197003031999031001", urutan: 7, wajib_default: true },
    ],
    organisasi_mitra: [
      { id: "30000000-0000-4000-8000-000000000001", nama: "Himpunan Mahasiswa Informatika (HMIF)", nama_ketua: "Raka Pratama", identitas: "NIM. 230202011" },
      { id: "30000000-0000-4000-8000-000000000002", nama: "UKM Robotika Kampus", nama_ketua: "Dina Permata", identitas: "NIM. 230303022" },
      { id: "30000000-0000-4000-8000-000000000003", nama: "Komunitas Teknologi Nusantara", nama_ketua: "Bagus Setiawan", identitas: "ID. KTN-2026-01" },
    ],
    anggota: [
      { id: "40000000-0000-4000-8000-000000000001", auth_user_id: null, departemen_id: null, nama: "Admin HIMTEKBI", nim: "000000000", email: "admin@himtekbi.contoh", no_hp: "081200000001", prodi: "Teknik Komputer & Bisnis", peran: "admin", aktif: true },
      { id: bphId, auth_user_id: null, departemen_id: null, nama: "Ketua HIMTEKBI (BPH)", nim: "230101001", email: "ketua@himtekbi.contoh", no_hp: "081200000002", prodi: "Teknik Komputer & Bisnis", peran: "bph", aktif: true },
      { id: koordRistek, auth_user_id: null, departemen_id: deptRistek, nama: "Nadia Kusuma", nim: "230101021", email: "ristek@himtekbi.contoh", no_hp: "081200000003", prodi: "Teknik Komputer & Bisnis", peran: "koordinator_departemen", aktif: true },
      { id: "40000000-0000-4000-8000-000000000004", auth_user_id: null, departemen_id: "10000000-0000-4000-8000-000000000002", nama: "Fajar Ramadhan", nim: "230101022", email: "psdm@himtekbi.contoh", no_hp: "081200000004", prodi: "Teknik Komputer & Bisnis", peran: "koordinator_departemen", aktif: true },
      { id: "40000000-0000-4000-8000-000000000005", auth_user_id: null, departemen_id: deptRistek, nama: "Siti Aminah", nim: "240101031", email: "siti@himtekbi.contoh", no_hp: "081200000005", prodi: "Teknik Komputer & Bisnis", peran: "koordinator_departemen", aktif: true },
      { id: "40000000-0000-4000-8000-000000000006", auth_user_id: null, departemen_id: deptRistek, nama: "Dimas Prasetyo", nim: "240101032", email: "dimas@himtekbi.contoh", no_hp: "081200000006", prodi: "Teknik Komputer & Bisnis", peran: "koordinator_departemen", aktif: true },
    ],
    kegiatan: [
      {
        id: keg1,
        departemen_id: deptRistek,
        nama: "Tech to School & Aplikasi Komputer",
        tema: "Membangun Literasi Digital Mahasiswa dan Pelajar",
        jenis: "Pelatihan/Workshop",
        kerja_sama: false,
        mitra_id: null,
        target_peserta: 40,
        ketua_pelaksana_id: "40000000-0000-4000-8000-000000000005",
        periode: "2026/2027",
        dibuat_oleh: koordRistek,
        dibuat_pada: "2026-11-28T09:00:00+07:00",
      },
      {
        id: keg2,
        departemen_id: deptRistek,
        nama: "Webinar Keamanan Siber Kampus",
        tema: "Melindungi Data Mahasiswa di Era AI",
        jenis: "Seminar/Webinar",
        kerja_sama: true,
        mitra_id: "30000000-0000-4000-8000-000000000001",
        target_peserta: 120,
        ketua_pelaksana_id: "40000000-0000-4000-8000-000000000006",
        periode: "2026/2027",
        dibuat_oleh: koordRistek,
        dibuat_pada: "2026-11-20T10:30:00+07:00",
      },
      {
        id: keg3,
        departemen_id: deptRistek,
        nama: "Kunjungan Industri Tech Hub",
        tema: "Mengenal Budaya Rekayasa Perangkat Lunak Modern",
        jenis: "Kunjungan/Studi Banding",
        kerja_sama: false,
        mitra_id: null,
        target_peserta: 35,
        ketua_pelaksana_id: "40000000-0000-4000-8000-000000000005",
        periode: "2026/2027",
        dibuat_oleh: koordRistek,
        dibuat_pada: "2026-11-15T14:00:00+07:00",
      },
    ],
    dokumen: [
      {
        id: dok1,
        kegiatan_id: keg1,
        tipe: "proposal",
        versi: 0,
        status: "draft",
        tahap: "departemen",
        isi: {
          latar_belakang:
            "Perkembangan teknologi menuntut pelajar dan mahasiswa menguasai keterampilan aplikasi komputer secara praktis.",
          tujuan: [
            "Meningkatkan kemampuan dasar pengoperasian perangkat lunak produktivitas.",
            "Memperkenalkan HIMTEKBI kepada siswa sekolah mitra.",
          ],
          sasaran:
            "Siswa SMA/SMK mitra dan mahasiswa baru program studi Teknik Komputer & Bisnis.",
        },
        tahap_form_terakhir: 6,
        diperbarui_pada: "2026-12-02T10:15:00+07:00",
      },
      {
        id: dok2,
        kegiatan_id: keg2,
        tipe: "proposal",
        versi: 1,
        status: "revisi",
        tahap: "bph",
        isi: {
          latar_belakang:
            "Ancaman phishing dan kebocoran data pribadi di kalangan mahasiswa semakin meningkat sehingga dibutuhkan edukasi keamanan siber praktis.",
          tujuan: [
            "Memberikan pemahaman dasar keamanan akun dan kata sandi.",
            "Melatih peserta mengenali tautan berbahaya.",
          ],
          sasaran: "Mahasiswa seluruh fakultas dan anggota HMIF.",
        },
        tahap_form_terakhir: 6,
        diperbarui_pada: "2026-12-01T16:40:00+07:00",
      },
      {
        id: dok3,
        kegiatan_id: keg3,
        tipe: "proposal",
        versi: 1,
        status: "diajukan",
        tahap: "bph",
        isi: {
          latar_belakang:
            "Mahasiswa perlu melihat langsung alur kerja tim produk dan rekayasa perangkat lunak di perusahaan teknologi.",
          tujuan: [
            "Mengetahui standar industri pengembangan web dan data.",
            "Membangun jejaring magang bagi anggota HIMTEKBI.",
          ],
          sasaran: "35 mahasiswa aktif Teknik Komputer & Bisnis.",
        },
        tahap_form_terakhir: 10,
        diperbarui_pada: "2026-11-30T11:20:00+07:00",
      },
    ],
    dokumen_versi: [],
    penandatangan: [],
    panitia: [
      { id: "70000000-0000-4000-8000-000000000001", kegiatan_id: keg1, anggota_id: null, nama: "Contoh Rektor, Ph.D.", identitas: "NUPTK. 197003031999031001", prodi: "-", kelompok: "pimpinan", sie: null, jabatan: "Pelindung", urutan: 1, dapat_sertifikat: false },
      { id: "70000000-0000-4000-8000-000000000002", kegiatan_id: keg1, anggota_id: null, nama: "Contoh Kabag Kemahasiswaan, M.Pd.", identitas: "NUPTK. 198501012015041001", prodi: "-", kelompok: "pimpinan", sie: null, jabatan: "Penasihat", urutan: 2, dapat_sertifikat: false },
      { id: "70000000-0000-4000-8000-000000000003", kegiatan_id: keg1, anggota_id: bphId, nama: "Ketua HIMTEKBI (BPH)", identitas: "230101001", prodi: "Teknik Komputer & Bisnis", kelompok: "pimpinan", sie: null, jabatan: "Penanggung Jawab", urutan: 3, dapat_sertifikat: true },
      { id: "70000000-0000-4000-8000-000000000004", kegiatan_id: keg1, anggota_id: bphId, nama: "Ketua HIMTEKBI (BPH)", identitas: "230101001", prodi: "Teknik Komputer & Bisnis", kelompok: "steering", sie: null, jabatan: "Steering Committee HIMTEKBI", urutan: 4, dapat_sertifikat: true },
      { id: "70000000-0000-4000-8000-000000000005", kegiatan_id: keg1, anggota_id: "40000000-0000-4000-8000-000000000005", nama: "Siti Aminah", identitas: "240101031", prodi: "Teknik Komputer & Bisnis", kelompok: "inti", sie: null, jabatan: "Ketua Pelaksana", urutan: 5, dapat_sertifikat: true },
      { id: "70000000-0000-4000-8000-000000000006", kegiatan_id: keg1, anggota_id: "40000000-0000-4000-8000-000000000006", nama: "Dimas Prasetyo", identitas: "240101032", prodi: "Teknik Komputer & Bisnis", kelompok: "inti", sie: null, jabatan: "Sekretaris", urutan: 6, dapat_sertifikat: true },
    ],
    jadwal: [
      { id: "90000000-0000-4000-8000-000000000001", kegiatan_id: keg1, jenis: "pelaksanaan", tanggal: "2026-10-05", jam_mulai: "08:00", jam_selesai: "14:00", tempat: "Lab Komputer Terpadu Lt. 2", acara: "Pelaksanaan Utama", keterangan: null, pj_panitia_id: "70000000-0000-4000-8000-000000000005", pj_manual: null },
    ],
    rabitem: [
      { id: "80000000-0000-4000-8000-000000000001", kegiatan_id: keg1, tipe: "pemasukan", sumber_atau_sie: "HTM Peserta", kelompok: null, keterangan: "Kontribusi peserta pelatihan", tanggal: null, jumlah: 40, satuan: "orang", harga: 15000, urutan: 1 },
      { id: "80000000-0000-4000-8000-000000000002", kegiatan_id: keg1, tipe: "pemasukan", sumber_atau_sie: "Kas Hima", kelompok: null, keterangan: "Subsidi kas HIMTEKBI", tanggal: null, jumlah: 1, satuan: "paket", harga: 600000, urutan: 2 },
      { id: "80000000-0000-4000-8000-000000000003", kegiatan_id: keg1, tipe: "pengeluaran", sumber_atau_sie: "Sie Konsumsi", kelompok: "Konsumsi Hari H", keterangan: "Snack peserta & panitia", tanggal: "2026-10-05", jumlah: 45, satuan: "kotak", harga: 8000, urutan: 1 },
      { id: "80000000-0000-4000-8000-000000000004", kegiatan_id: keg1, tipe: "pengeluaran", sumber_atau_sie: "Sie Acara", kelompok: "Perlengkapan Modul", keterangan: "Cetak modul & sertifikat", tanggal: "2026-10-05", jumlah: 45, satuan: "paket", harga: 5800, urutan: 2 },
    ],
    lampiran: [],
    komentar: [
      {
        id: "a0000000-0000-4000-8000-000000000001",
        dokumen_id: dok2,
        versi: 1,
        penulis_id: bphId,
        bagian: "Tahap 6 · RAB",
        isi: "Mohon pisahkan rincian pembagian sisa dana antara HIMTEKBI dan HMIF sebagai mitra.",
        selesai: false,
        induk_id: null,
      },
      {
        id: "a0000000-0000-4000-8000-000000000002",
        dokumen_id: dok2,
        versi: 1,
        penulis_id: bphId,
        bagian: "Tahap 3 · Tujuan",
        isi: "Tambahkan target luaran kuantitatif peserta pada bagian sasaran.",
        selesai: false,
        induk_id: null,
      },
    ],
    persetujuan: [],
    riwayat_aktivitas: [
      {
        id: "b0000000-0000-4000-8000-000000000001",
        kegiatan_id: keg2,
        dokumen_id: dok2,
        pelaku_id: bphId,
        aksi: "meminta_revisi",
        detail: { versi: 1, catatan: "2 komentar revisi dari BPH" },
        waktu: "2026-12-01T16:40:00+07:00",
      },
    ],
    notifikasi: [],
    kata_sandi_demo: {
      "admin@himtekbi.contoh": "demo1234",
      "ketua@himtekbi.contoh": "demo1234",
      "ristek@himtekbi.contoh": "demo1234",
      "psdm@himtekbi.contoh": "demo1234",
      "siti@himtekbi.contoh": "password123",
      "dimas@himtekbi.contoh": "password123",
    },
  };
}

export function bacaPreviewDatabase(): PreviewDatabase {
  const filePath = lokasiBerkasPreview();
  try {
    if (fs.existsSync(filePath)) {
      const raw = fs.readFileSync(filePath, "utf8");
      return JSON.parse(raw) as PreviewDatabase;
    }
  } catch {
    // Jika berkas rusak, inisialisasi ulang data contoh
  }
  const awal = buatDataAwalPreview();
  simpanPreviewDatabase(awal);
  return awal;
}

export function simpanPreviewDatabase(db: PreviewDatabase): void {
  const filePath = lokasiBerkasPreview();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(db, null, 2), "utf8");
}
