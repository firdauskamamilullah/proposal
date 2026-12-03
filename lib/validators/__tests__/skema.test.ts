import { describe, expect, it } from "vitest";
import {
  berkasUnggahanSkema,
  hitungRingkasanRab,
  kegiatanSkema,
  rabItemSkema,
} from "../skema";

describe("Validasi skema HIMTEKBI (zod)", () => {
  it("mewajibkan mitra_id saat kegiatan kerja_sama bernilai true", () => {
    const gagal = kegiatanSkema.safeParse({
      nama: "Seminar Nasional",
      tema: "Teknologi Terapan",
      jenis: "Seminar/Webinar",
      kerja_sama: true,
      mitra_id: null,
      target_peserta: 100,
    });
    expect(gagal.success).toBe(false);

    const berhasil = kegiatanSkema.safeParse({
      nama: "Seminar Nasional",
      tema: "Teknologi Terapan",
      jenis: "Seminar/Webinar",
      kerja_sama: true,
      mitra_id: "30000000-0000-4000-8000-000000000001",
      target_peserta: 100,
    });
    expect(berhasil.success).toBe(true);
  });

  it("menolak harga desimal dan negatif pada item RAB", () => {
    const desimal = rabItemSkema.safeParse({
      tipe: "pengeluaran",
      sumber_atau_sie: "Sie Konsumsi",
      keterangan: "Snack",
      jumlah: 10,
      satuan: "kotak",
      harga: 8500.5,
      urutan: 1,
    });
    expect(desimal.success).toBe(false);

    const negatif = rabItemSkema.safeParse({
      tipe: "pemasukan",
      sumber_atau_sie: "HTM Peserta",
      keterangan: "Tiket",
      jumlah: 10,
      satuan: "orang",
      harga: -1000,
      urutan: 1,
    });
    expect(negatif.success).toBe(false);
  });

  it("menghitung ringkasan RAB acuan PRD Bagian 13 dengan tepat", () => {
    const ringkasan = hitungRingkasanRab([
      { tipe: "pemasukan", jumlah: 40, harga: 15000 },
      { tipe: "pemasukan", jumlah: 1, harga: 600000 },
      { tipe: "pengeluaran", jumlah: 45, harga: 8000 },
      { tipe: "pengeluaran", jumlah: 45, harga: 5800 },
    ]);
    expect(ringkasan.totalPemasukan).toBe(1200000);
    expect(ringkasan.totalPengeluaran).toBe(621000);
    expect(ringkasan.sisaDana).toBe(579000);
  });

  it("memvalidasi format dan ukuran maksimal berkas unggahan 5 MB (BR-10)", () => {
    expect(
      berkasUnggahanSkema.safeParse({
        nama: "cv-pemateri.pdf",
        tipeMime: "application/pdf",
        ukuranByte: 1024 * 1024,
      }).success,
    ).toBe(true);

    expect(
      berkasUnggahanSkema.safeParse({
        nama: "dokumen.docx",
        tipeMime: "application/msword",
        ukuranByte: 1024,
      }).success,
    ).toBe(false);

    expect(
      berkasUnggahanSkema.safeParse({
        nama: "banner.png",
        tipeMime: "image/png",
        ukuranByte: 6 * 1024 * 1024,
      }).success,
    ).toBe(false);
  });
});
