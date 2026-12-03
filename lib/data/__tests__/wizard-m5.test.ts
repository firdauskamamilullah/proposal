import fs from "node:fs";
import path from "node:path";
import ExcelJS from "exceljs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AKUN_DEMO_CONTOH } from "@/lib/auth/skema";
import { buatWorkbookRabXlsx } from "@/lib/export/rab-xlsx";
import type { Jadwal, RabItem } from "@/lib/types/database";
import { ambilDataWizardProposal } from "../wizard";
import {
  simpanTahap7Wizard,
  submitProposalWizard,
} from "../wizard-m5";
import {
  cariPeringatanTanggalPersiapan,
  periksaKelengkapanProposal,
  susunLinimasaOtomatis,
  susunMatriksLinimasa,
} from "../wizard-m5-helpers";

describe("Wizard Proposal Tahap 6–10 (M5)", () => {
  const storePath = path.join(process.cwd(), ".next", "himtekbi-preview-store.json");
  let backupStore: string | null = null;

  beforeAll(() => {
    backupStore = fs.existsSync(storePath) ? fs.readFileSync(storePath, "utf8") : null;
    if (fs.existsSync(storePath)) fs.unlinkSync(storePath);
  });

  afterAll(() => {
    if (backupStore !== null) {
      fs.writeFileSync(storePath, backupStore, "utf8");
    } else if (fs.existsSync(storePath)) {
      fs.unlinkSync(storePath);
    }
  });
  it("menyusun linimasa otomatis secara kronologis dan mendeteksi tanggal persiapan melewati hari H", () => {
    const jadwal: Jadwal[] = [
      { id: "1", kegiatan_id: "k1", jenis: "rundown", tanggal: "2026-10-05", jam_mulai: "09:00", jam_selesai: "10:00", tempat: null, acara: "Materi 1", keterangan: null, pj_panitia_id: null, pj_manual: "Panitia" },
      { id: "2", kegiatan_id: "k1", jenis: "persiapan", tanggal: "2026-10-01", jam_mulai: null, jam_selesai: null, tempat: null, acara: "Gladi bersih", keterangan: "Simulasi", pj_panitia_id: null, pj_manual: null },
      { id: "3", kegiatan_id: "k1", jenis: "persiapan", tanggal: "2026-10-10", jam_mulai: null, jam_selesai: null, tempat: null, acara: "Evaluasi", keterangan: "Pasca acara", pj_panitia_id: null, pj_manual: null },
      { id: "4", kegiatan_id: "k1", jenis: "persiapan", tanggal: "2026-10-08", jam_mulai: null, jam_selesai: null, tempat: null, acara: "Rapat progres", keterangan: "Telat", pj_panitia_id: null, pj_manual: null },
    ];

    const linimasa = susunLinimasaOtomatis(jadwal);
    expect(linimasa.map((l) => l.judul)).toEqual([
      "Gladi bersih",
      "Materi 1",
      "Rapat progres",
      "Evaluasi",
    ]);

    const peringatan = cariPeringatanTanggalPersiapan(
      jadwal.filter((j) => j.jenis === "persiapan"),
      [{ tanggal: "2026-10-05" }],
    );
    expect(peringatan).toEqual(["Rapat progres"]);

    const matriks = susunMatriksLinimasa(linimasa);
    expect(matriks.daftarBulan.map((b) => b.labelBulan)).toEqual(["Oktober"]);
    expect(matriks.baris.map((b) => b.mingguKe)).toEqual([1, 1, 2, 2]);
    expect(matriks.baris[0]?.labelTanggal).toBe("1 Okt");
  });

  it("menghasilkan workbook .xlsx 3 sheet (Pemasukan, Pengeluaran, Rancangan) dengan gaya dan rumus aktif sesuai template", async () => {
    const items: RabItem[] = [
      { id: "1", kegiatan_id: "k1", tipe: "pemasukan", sumber_atau_sie: "HTM Peserta", kelompok: null, keterangan: "Tiket", tanggal: null, jumlah: 40, satuan: "orang", harga: 15000, urutan: 1 },
      { id: "2", kegiatan_id: "k1", tipe: "pemasukan", sumber_atau_sie: "Kas Hima", kelompok: null, keterangan: "Subsidi", tanggal: null, jumlah: 1, satuan: "paket", harga: 600000, urutan: 2 },
      { id: "3", kegiatan_id: "k1", tipe: "pengeluaran", sumber_atau_sie: "Sie Konsumsi", kelompok: "Hari H", keterangan: "Snack", tanggal: "2026-10-05", jumlah: 45, satuan: "kotak", harga: 8000, urutan: 1 },
      { id: "4", kegiatan_id: "k1", tipe: "pengeluaran", sumber_atau_sie: "Sie Acara", kelompok: "Modul", keterangan: "Cetak", tanggal: "2026-10-05", jumlah: 45, satuan: "paket", harga: 5800, urutan: 2 },
    ];

    const buf = await buatWorkbookRabXlsx({
      kegiatan: {
        nama: "Tech to School",
        tema: "Literasi",
        periode: "2026/2027",
        kerja_sama: false,
      },
      departemenNama: "Ristek",
      mitraNama: null,
      items,
    });

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as unknown as ArrayBuffer);

    const wsMasuk = wb.getWorksheet("Pemasukan");
    const wsKeluar = wb.getWorksheet("Pengeluaran");
    const wsRancangan = wb.getWorksheet("Rancangan");
    expect(wsMasuk).toBeDefined();
    expect(wsKeluar).toBeDefined();
    expect(wsRancangan).toBeDefined();

    // Cek gaya Arial 12pt & warna banner/subheader sesuai contoh RAB_FSTIVAL_1.0.xlsx
    expect(wsMasuk!.getCell("D2").font?.name).toBe("Arial");
    expect(wsMasuk!.getCell("D2").font?.size).toBe(12);
    expect((wsMasuk!.getCell("D2").fill as ExcelJS.FillPattern).fgColor?.argb).toBe("FFFFC000");
    expect((wsMasuk!.getCell("D3").fill as ExcelJS.FillPattern).fgColor?.argb).toBe("FFF8CBAD");

    const rumusDitemukan: string[] = [];
    for (const ws of [wsMasuk!, wsKeluar!, wsRancangan!]) {
      ws.eachRow((row) => {
        row.eachCell((cell) => {
          if (
            cell.value &&
            typeof cell.value === "object" &&
            "formula" in cell.value
          ) {
            rumusDitemukan.push(String(cell.value.formula));
          }
        });
      });
    }

    expect(rumusDitemukan.some((f) => f.includes("*"))).toBe(true);
    expect(rumusDitemukan.some((f) => f.startsWith("SUM("))).toBe(true);
    expect(rumusDitemukan.some((f) => f.startsWith("Pemasukan!H"))).toBe(true);
    expect(rumusDitemukan.some((f) => f.startsWith("Pengeluaran!J"))).toBe(true);
    expect(rumusDitemukan.some((f) => f === "E5-E6")).toBe(true);
    expect(rumusDitemukan.some((f) => f === "E5-E6-E7")).toBe(true);
  });

  it("memblokir submit bila bagian inti kosong dan membuat snapshot v1 serta mengunci form saat lengkap", async () => {
    const ristek = AKUN_DEMO_CONTOH.find(
      (a) => a.email === "ristek@himtekbi.contoh",
    )!;
    const kegId = "50000000-0000-4000-8000-000000000001";

    // Awalnya rundown hari H masih kosong pada keg1 -> harus diblokir
    const awal = await ambilDataWizardProposal(ristek, kegId);
    expect(awal).not.toBeNull();
    const cekAwal = periksaKelengkapanProposal(awal!);
    expect(cekAwal.siapSubmit).toBe(false);
    expect(cekAwal.daftarBlokir.some((b) => b.kode === "rundown")).toBe(true);

    const gagalSubmit = await submitProposalWizard(ristek, kegId);
    expect(gagalSubmit.sukses).toBe(false);

    // Lengkapi rundown hari H (Tahap 7) -> masih tanpa lampiran (peringatan saja, tetap boleh submit)
    const simpanAcara = await simpanTahap7Wizard(ristek, kegId, {
      persiapan: [
        { id: "jdl-p1", tanggal: "2026-10-01", acara: "Pengajuan proposal", keterangan: "Ke BPH" },
      ],
      rundown: [
        { id: "jdl-r1", tanggal: "2026-10-05", jam_mulai: "08:00", jam_selesai: "10:00", acara: "Pembukaan", pj_panitia_id: null, pj_manual: "MC" },
      ],
    });
    expect(simpanAcara.sukses).toBe(true);

    const suksesSubmit = await submitProposalWizard(ristek, kegId);
    expect(suksesSubmit).toEqual({ sukses: true, versiBaru: 1 });

    // Setelah submit, status menjadi 'diajukan' di tahap 'bph' dan form terkunci (BR-1)
    const sesudah = await ambilDataWizardProposal(ristek, kegId);
    expect(sesudah!.dokumen.status).toBe("diajukan");
    expect(sesudah!.dokumen.tahap).toBe("bph");
    expect(sesudah!.dokumen.versi).toBe(1);
    expect(sesudah!.bisaEdit).toBe(false);
  });
});
