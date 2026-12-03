import { describe, expect, it } from "vitest";
import {
  formatRupiah,
  formatTanggalIndonesia,
  formatTanggalPendek,
  hitungTotalItemRab,
} from "../indonesia";

describe("Helper format Indonesia & RAB", () => {
  it("memformat rupiah sesuai standar PRD", () => {
    expect(formatRupiah(200000)).toBe("Rp. 200.000");
    expect(formatRupiah(0)).toBe("Rp. 0");
    expect(formatRupiah(-50000)).toBe("-Rp. 50.000");
    expect(formatRupiah(BigInt(1200000))).toBe("Rp. 1.200.000");
  });

  it("menghitung total item RAB dengan bilangan bulat tanpa disimpan", () => {
    expect(hitungTotalItemRab(40, 30000)).toBe(1200000);
    const pemasukan = hitungTotalItemRab(40, 30000);
    const pengeluaran = hitungTotalItemRab(3, 207000);
    const sisa = pemasukan - pengeluaran;
    expect(pemasukan).toBe(1200000);
    expect(pengeluaran).toBe(621000);
    expect(sisa).toBe(579000);
    expect(formatRupiah(sisa)).toBe("Rp. 579.000");
  });

  it("memformat tanggal Indonesia pada zona waktu Asia/Jakarta", () => {
    // 2026-10-05T00:00:00+07:00 adalah Senin, 5 Oktober 2026 di Asia/Jakarta
    const tanggal = new Date("2026-10-05T00:00:00+07:00");
    expect(formatTanggalIndonesia(tanggal)).toBe("Senin, 5 Oktober 2026");
    expect(formatTanggalPendek(tanggal)).toBe("5 Okt 2026");
  });
});
