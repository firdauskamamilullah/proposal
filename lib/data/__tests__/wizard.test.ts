import { describe, expect, it } from "vitest";
import { AKUN_DEMO_CONTOH } from "@/lib/auth/skema";
import { ambilDataWizardProposal, simpanTahap5Wizard } from "../wizard";
import {
  DAFTAR_TAHAP_WIZARD,
  cariDuplikatPanitia,
  hitungKataTeks,
  normalisasiTahapWizard,
  susunPenandatanganOtomatis,
  urutkanPanitiaBaku,
} from "../wizard-helpers";
import type { Panitia, Pejabat } from "@/lib/types/database";

const CONTOH_PEJABAT: Pejabat[] = [
  { id: "p1", kode: "ketua_himtekbi", jabatan: "Ketua HIMTEKBI", nama: "Ketua Hima", identitas: "NIM 1", urutan: 2, wajib_default: true },
  { id: "p2", kode: "dekan", jabatan: "Dekan Fakultas Teknologi dan Bisnis", nama: "Dekan FT", identitas: "NUPTK 2", urutan: 5, wajib_default: false },
  { id: "p3", kode: "wakil_rektor", jabatan: "Wakil Rektor", nama: "Wakil Rektor", identitas: "NUPTK 3", urutan: 6, wajib_default: true },
];

describe("Wizard Proposal Tahap 1–5 (M4)", () => {
  it("menyusun penandatangan otomatis, opsional Dekan, mitra tidak wajib (bisa dihapus), dan menjaga edit manual", () => {
    const dasar = susunPenandatanganOtomatis({
      dokumenId: "d1",
      daftarPejabat: CONTOH_PEJABAT,
      sertakanDekan: false,
      kerjaSama: false,
      mitra: null,
      ketuaPelaksana: { nama: "Siti Aminah", nim: "240101" },
      existing: [],
    });
    expect(dasar.map((x) => x.jabatan)).toEqual([
      "Ketua Pelaksana",
      "Ketua HIMTEKBI",
      "Wakil Rektor",
    ]);
    expect(dasar.every((x) => x.wajib)).toBe(true);

    const denganManualDanMitra = susunPenandatanganOtomatis({
      dokumenId: "d1",
      daftarPejabat: CONTOH_PEJABAT,
      sertakanDekan: true,
      kerjaSama: true,
      mitra: {
        id: "m1",
        nama: "HMIF",
        nama_ketua: "Raka",
        identitas: "NIM 99",
      },
      ketuaPelaksana: { nama: "Siti Aminah", nim: "240101" },
      existing: [
        {
          id: "ttd-warek",
          dokumen_id: "d1",
          jabatan: "Wakil Rektor",
          nama: "a.n. Wakil Rektor III",
          identitas: "NUPTK 9",
          wajib: true,
          diganti_manual: true,
          urutan: 6,
        },
      ],
    });
    expect(denganManualDanMitra.map((x) => x.jabatan)).toEqual([
      "Ketua Pelaksana",
      "Ketua HIMTEKBI",
      "Dekan Fakultas Teknologi dan Bisnis",
      "Wakil Rektor",
      "Ketua HMIF",
    ]);
    expect(
      denganManualDanMitra.find((x) => x.jabatan === "Wakil Rektor")?.nama,
    ).toBe("a.n. Wakil Rektor III");
    expect(
      denganManualDanMitra.find((x) => x.jabatan === "Ketua HMIF")?.wajib,
    ).toBe(false);
    expect(
      denganManualDanMitra.find((x) => x.jabatan === "Dekan Fakultas Teknologi dan Bisnis")?.wajib,
    ).toBe(false);
  });

  it("menghitung jumlah kata Latar Belakang dengan tepat", () => {
    expect(hitungKataTeks("")).toBe(0);
    expect(hitungKataTeks("**Kegiatan** ini *sangat* penting bagi mahasiswa.")).toBe(6);
  });

  it("mengurutkan panitia sesuai urutan baku dan mendeteksi duplikat", () => {
    const acak: Panitia[] = [
      { id: "1", kegiatan_id: "k1", anggota_id: "a1", nama: "Budi", identitas: "1", prodi: "TKB", kelompok: "sie", sie: "Sie Acara", jabatan: "Anggota", urutan: 1, dapat_sertifikat: true },
      { id: "2", kegiatan_id: "k1", anggota_id: "a2", nama: "Siti", identitas: "2", prodi: "TKB", kelompok: "inti", sie: null, jabatan: "Sekretaris", urutan: 2, dapat_sertifikat: true },
      { id: "3", kegiatan_id: "k1", anggota_id: "a1", nama: "Budi", identitas: "1", prodi: "TKB", kelompok: "sie", sie: "Sie Acara", jabatan: "Koordinator", urutan: 3, dapat_sertifikat: true },
      { id: "4", kegiatan_id: "k1", anggota_id: "a3", nama: "Raka", identitas: "3", prodi: "TKB", kelompok: "inti", sie: null, jabatan: "Ketua Pelaksana", urutan: 4, dapat_sertifikat: true },
    ];

    const urut = urutkanPanitiaBaku(acak);
    expect(urut.map((x) => `${x.jabatan}:${x.nama}`)).toEqual([
      "Ketua Pelaksana:Raka",
      "Sekretaris:Siti",
      "Koordinator:Budi",
      "Anggota:Budi",
    ]);

    expect(cariDuplikatPanitia(urut)).toEqual(["Budi"]);
  });

  it("menjaga baris pimpinan dan steering tetap terkunci saat koordinator menyimpan Tahap 5 (BR-3)", async () => {
    const ristek = AKUN_DEMO_CONTOH.find(
      (a) => a.email === "ristek@himtekbi.contoh",
    )!;
    const kegId = "50000000-0000-4000-8000-000000000001";

    const sebelum = await ambilDataWizardProposal(ristek, kegId);
    expect(sebelum).not.toBeNull();
    const jumlahTerkunciAwal = sebelum!.panitia.filter(
      (p) => p.kelompok === "pimpinan" || p.kelompok === "steering",
    ).length;
    expect(jumlahTerkunciAwal).toBeGreaterThan(0);

    // Simulasikan payload nakal tanpa baris pimpinan/steering
    const hanyaInti = sebelum!.panitia.filter(
      (p) => p.kelompok === "inti" || p.kelompok === "sie",
    );
    const res = await simpanTahap5Wizard(ristek, kegId, { panitia: hanyaInti });
    expect(res.sukses).toBe(true);

    const sesudah = await ambilDataWizardProposal(ristek, kegId);
    const jumlahTerkunciSesudah = sesudah!.panitia.filter(
      (p) => p.kelompok === "pimpinan" || p.kelompok === "steering",
    ).length;
    expect(jumlahTerkunciSesudah).toBe(jumlahTerkunciAwal);
  });

  it("menyediakan 5 tahap wizard dan menormalisasi tahap lama ke rentang 1–5", () => {
    expect(DAFTAR_TAHAP_WIZARD).toHaveLength(5);
    expect(DAFTAR_TAHAP_WIZARD.map((t) => t.nomor)).toEqual([1, 2, 3, 4, 5]);
    expect(normalisasiTahapWizard(0)).toBe(1);
    expect(normalisasiTahapWizard(1)).toBe(1);
    expect(normalisasiTahapWizard(2)).toBe(2);
    expect(normalisasiTahapWizard(5)).toBe(5);
    expect(normalisasiTahapWizard(6)).toBe(3);
    expect(normalisasiTahapWizard(8)).toBe(4);
    expect(normalisasiTahapWizard(10)).toBe(5);
    expect(normalisasiTahapWizard(12)).toBe(5);
  });
});
