import ExcelJS from "exceljs";
import { formatTanggalIndonesia } from "@/lib/format/indonesia";
import type { Kegiatan, RabItem } from "@/lib/types/database";

const BORDER_TIPIS: Partial<ExcelJS.Borders> = {
  top: { style: "thin" },
  bottom: { style: "thin" },
  left: { style: "thin" },
  right: { style: "thin" },
};

const FONT_STANDAR: Partial<ExcelJS.Font> = {
  name: "Arial",
  size: 12,
  color: { argb: "FF000000" },
};

const FONT_TEBAL: Partial<ExcelJS.Font> = {
  ...FONT_STANDAR,
  bold: true,
};

const FILL_KUNING_EMAS: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FFFFC000" },
};

const FILL_SALMON_MUDA: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FFF8CBAD" },
};

const FORMAT_RP_EXCEL =
  '_-[$Rp-421]* #,##0_-;-[$Rp-421]* #,##0_-;_-[$Rp-421]* "-"??_-;_-@_-';

function formatTanggalRab(tanggal: string | null): string {
  if (!tanggal) return "";
  const d = new Date(`${tanggal}T12:00:00+07:00`);
  if (Number.isNaN(d.getTime())) return tanggal;
  const teks = formatTanggalIndonesia(d);
  // Hilangkan nama hari agar ringkas seperti "18 Desember 2025"
  return teks.includes(",") ? teks.split(",")[1]?.trim() ?? teks : teks;
}

function terapkanGayaSel(
  cell: ExcelJS.Cell,
  opsi: {
    font?: Partial<ExcelJS.Font>;
    fill?: ExcelJS.Fill;
    horizontal?: ExcelJS.Alignment["horizontal"];
    numFmt?: string;
    border?: boolean;
  } = {},
) {
  cell.font = opsi.font ?? FONT_STANDAR;
  if (opsi.fill) cell.fill = opsi.fill;
  cell.alignment = {
    horizontal: opsi.horizontal ?? "center",
    vertical: "middle",
    wrapText: true,
  };
  if (opsi.numFmt) cell.numFmt = opsi.numFmt;
  if (opsi.border !== false) cell.border = BORDER_TIPIS;
}

function gabungkanSelVertikalSama(
  ws: ExcelJS.Worksheet,
  kolom: number,
  barisAwal: number,
  barisAkhir: number,
) {
  if (barisAkhir <= barisAwal) return;
  let mulai = barisAwal;
  let nilaiSaatIni = String(ws.getCell(barisAwal, kolom).value ?? "").trim();

  for (let r = barisAwal + 1; r <= barisAkhir + 1; r += 1) {
    const nilaiBerikut =
      r <= barisAkhir ? String(ws.getCell(r, kolom).value ?? "").trim() : null;
    if (nilaiBerikut === nilaiSaatIni && nilaiSaatIni !== "") {
      continue;
    }
    if (nilaiSaatIni !== "" && r - 1 > mulai) {
      ws.mergeCells(mulai, kolom, r - 1, kolom);
    }
    if (r <= barisAkhir) {
      mulai = r;
      nilaiSaatIni = nilaiBerikut ?? "";
    }
  }
}

/**
 * Menghasilkan file RAB .xlsx mengikuti contoh resmi HIMTEKBI (RAB_FSTIVAL_1.0.xlsx):
 * - 3 sheet terpisah: "Pemasukan", "Pengeluaran", "Rancangan"
 * - Font Arial 12pt, warna banner #FFC000, subheader/Sie #F8CBAD
 * - Rumus Excel aktif antar-kolom dan antar-sheet
 */
export async function buatWorkbookRabXlsx({
  kegiatan,
  departemenNama,
  mitraNama,
  items,
}: {
  kegiatan: Pick<Kegiatan, "nama" | "tema" | "periode" | "kerja_sama">;
  departemenNama: string;
  mitraNama: string | null;
  items: RabItem[];
}): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = "HIMTEKBI Workspace";
  wb.created = new Date();

  const pemasukan = items
    .filter((i) => i.tipe === "pemasukan")
    .sort((a, b) => a.urutan - b.urutan);

  const pengeluaran = items
    .filter((i) => i.tipe === "pengeluaran")
    .sort((a, b) => {
      const sieCmp = a.sumber_atau_sie.localeCompare(b.sumber_atau_sie, "id");
      if (sieCmp !== 0) return sieCmp;
      return a.urutan - b.urutan;
    });

  const totalMasukNilai = pemasukan.reduce(
    (acc, i) => acc + i.jumlah * i.harga,
    0,
  );
  const totalKeluarNilai = pengeluaran.reduce(
    (acc, i) => acc + i.jumlah * i.harga,
    0,
  );

  // ==========================================================================
  // SHEET 1: PEMASUKAN (kolom D..H mulai baris 2)
  // ==========================================================================
  const wsMasuk = wb.addWorksheet("Pemasukan");
  wsMasuk.columns = [
    { width: 4 },
    { width: 4 },
    { width: 6 },
    { width: 34 }, // D: Keterangan
    { width: 10 }, // E: Qyt
    { width: 12 }, // F: Satuan
    { width: 18 }, // G: Biaya
    { width: 18 }, // H: Jumlah
  ];

  wsMasuk.mergeCells("D1:H1");
  const infoMasuk = wsMasuk.getCell("D1");
  infoMasuk.value = `${kegiatan.nama} (${departemenNama} · ${kegiatan.periode || "-"})`;
  infoMasuk.font = { name: "Arial", size: 11, italic: true };
  infoMasuk.alignment = { horizontal: "left", vertical: "middle" };

  wsMasuk.mergeCells("D2:H2");
  for (let c = 4; c <= 8; c += 1) {
    const cell = wsMasuk.getCell(2, c);
    if (c === 4) cell.value = "Pemasukan";
    terapkanGayaSel(cell, { font: FONT_TEBAL, fill: FILL_KUNING_EMAS });
  }
  wsMasuk.getRow(2).height = 20;

  const judulKolomMasuk = ["Keterangan", "Qyt", "Satuan", "Biaya", "Jumlah"];
  judulKolomMasuk.forEach((judul, idx) => {
    const cell = wsMasuk.getCell(3, 4 + idx);
    cell.value = judul;
    terapkanGayaSel(cell, { fill: FILL_SALMON_MUDA });
  });
  wsMasuk.getRow(3).height = 19;

  let barisMasuk = 4;
  const awalDataMasuk = barisMasuk;
  if (pemasukan.length === 0) {
    const r = wsMasuk.getRow(barisMasuk);
    r.getCell(4).value = "Belum ada item pemasukan";
    r.getCell(5).value = 0;
    r.getCell(6).value = "-";
    r.getCell(7).value = 0;
    r.getCell(8).value = { formula: `G${barisMasuk}*E${barisMasuk}`, result: 0 };
    for (let c = 4; c <= 8; c += 1) {
      terapkanGayaSel(r.getCell(c), {
        numFmt: c >= 7 ? FORMAT_RP_EXCEL : undefined,
      });
    }
    barisMasuk += 1;
  } else {
    for (const item of pemasukan) {
      const r = wsMasuk.getRow(barisMasuk);
      const label = item.keterangan
        ? `${item.sumber_atau_sie} - ${item.keterangan}`
        : item.sumber_atau_sie;
      r.getCell(4).value = label;
      r.getCell(5).value = item.jumlah;
      r.getCell(6).value = item.satuan;
      r.getCell(7).value = item.harga;
      r.getCell(8).value = {
        formula: `G${barisMasuk}*E${barisMasuk}`,
        result: item.jumlah * item.harga,
      };
      for (let c = 4; c <= 8; c += 1) {
        terapkanGayaSel(r.getCell(c), {
          numFmt: c >= 7 ? FORMAT_RP_EXCEL : undefined,
        });
      }
      barisMasuk += 1;
    }
  }
  const akhirDataMasuk = barisMasuk - 1;
  const barisTotalMasuk = barisMasuk;

  wsMasuk.mergeCells(barisTotalMasuk, 4, barisTotalMasuk, 7);
  for (let c = 4; c <= 7; c += 1) {
    const cell = wsMasuk.getCell(barisTotalMasuk, c);
    if (c === 4) cell.value = "Total";
    terapkanGayaSel(cell, { font: FONT_TEBAL });
  }
  const cellTotalMasuk = wsMasuk.getCell(barisTotalMasuk, 8);
  cellTotalMasuk.value = {
    formula: `SUM(H${awalDataMasuk}:H${akhirDataMasuk})`,
    result: totalMasukNilai,
  };
  terapkanGayaSel(cellTotalMasuk, {
    font: FONT_TEBAL,
    horizontal: "right",
    numFmt: FORMAT_RP_EXCEL,
  });

  // ==========================================================================
  // SHEET 2: PENGELUARAN (kolom C..J mulai baris 3)
  // ==========================================================================
  const wsKeluar = wb.addWorksheet("Pengeluaran");
  wsKeluar.columns = [
    { width: 4 },
    { width: 4 },
    { width: 6 }, // C: No.
    { width: 22 }, // D: Tanggal
    { width: 32 }, // E: Kegiatan
    { width: 28 }, // F: Keterangan
    { width: 10 }, // G: Jumlah
    { width: 11 }, // H: Satuan
    { width: 16 }, // I: Biaya
    { width: 18 }, // J: Total
  ];

  wsKeluar.mergeCells("C2:J2");
  const infoKeluar = wsKeluar.getCell("C2");
  infoKeluar.value = `RAB Pengeluaran — ${kegiatan.nama}`;
  infoKeluar.font = { name: "Arial", size: 11, italic: true };

  wsKeluar.mergeCells("C3:J3");
  for (let c = 3; c <= 10; c += 1) {
    const cell = wsKeluar.getCell(3, c);
    if (c === 3) cell.value = "Pengeluaran";
    terapkanGayaSel(cell, { font: FONT_TEBAL, fill: FILL_KUNING_EMAS });
  }
  wsKeluar.getRow(3).height = 20;

  const judulKolomKeluar = [
    "No.",
    "Tanggal",
    "Kegiatan",
    "Keterangan",
    "Jumlah",
    "Satuan",
    "Biaya",
    "Total",
  ];
  judulKolomKeluar.forEach((judul, idx) => {
    const cell = wsKeluar.getCell(4, 3 + idx);
    cell.value = judul;
    terapkanGayaSel(cell, {});
  });
  wsKeluar.getRow(4).height = 19;

  let barisKeluar = 5;
  const rentangItemKeluar: string[] = [];

  if (pengeluaran.length === 0) {
    const r = wsKeluar.getRow(barisKeluar);
    r.getCell(3).value = 1;
    r.getCell(4).value = "-";
    r.getCell(5).value = "-";
    r.getCell(6).value = "Belum ada item pengeluaran";
    r.getCell(7).value = 0;
    r.getCell(8).value = "-";
    r.getCell(9).value = 0;
    r.getCell(10).value = {
      formula: `I${barisKeluar}*G${barisKeluar}`,
      result: 0,
    };
    for (let c = 3; c <= 10; c += 1) {
      terapkanGayaSel(r.getCell(c), {
        numFmt: c >= 9 ? FORMAT_RP_EXCEL : undefined,
      });
    }
    rentangItemKeluar.push(`J${barisKeluar}:J${barisKeluar}`);
    barisKeluar += 1;
  } else {
    const sieBerurutan: string[] = [];
    for (const item of pengeluaran) {
      if (!sieBerurutan.includes(item.sumber_atau_sie)) {
        sieBerurutan.push(item.sumber_atau_sie);
      }
    }

    let nomor = 1;
    for (const namaSie of sieBerurutan) {
      wsKeluar.mergeCells(barisKeluar, 3, barisKeluar, 10);
      for (let c = 3; c <= 10; c += 1) {
        const cell = wsKeluar.getCell(barisKeluar, c);
        if (c === 3) cell.value = namaSie;
        terapkanGayaSel(cell, { fill: FILL_SALMON_MUDA });
      }
      wsKeluar.getRow(barisKeluar).height = 19;
      barisKeluar += 1;

      const itemSie = pengeluaran.filter((p) => p.sumber_atau_sie === namaSie);
      const awalSie = barisKeluar;
      for (const item of itemSie) {
        const r = wsKeluar.getRow(barisKeluar);
        r.getCell(3).value = nomor++;
        r.getCell(4).value = formatTanggalRab(item.tanggal);
        r.getCell(5).value = (item.kelompok ?? "").trim();
        r.getCell(6).value = item.keterangan;
        r.getCell(7).value = item.jumlah;
        r.getCell(8).value = item.satuan;
        r.getCell(9).value = item.harga;
        r.getCell(10).value = {
          formula: `I${barisKeluar}*G${barisKeluar}`,
          result: item.jumlah * item.harga,
        };
        for (let c = 3; c <= 10; c += 1) {
          terapkanGayaSel(r.getCell(c), {
            numFmt: c >= 9 ? FORMAT_RP_EXCEL : undefined,
          });
        }
        barisKeluar += 1;
      }
      const akhirSie = barisKeluar - 1;
      rentangItemKeluar.push(`J${awalSie}:J${akhirSie}`);
      // Gabungkan sel vertikal untuk Tanggal & Kegiatan yang sama berurutan
      gabungkanSelVertikalSama(wsKeluar, 4, awalSie, akhirSie);
      gabungkanSelVertikalSama(wsKeluar, 5, awalSie, akhirSie);
    }
  }

  const barisSubTotalKeluar = barisKeluar;
  wsKeluar.mergeCells(barisSubTotalKeluar, 3, barisSubTotalKeluar, 9);
  for (let c = 3; c <= 9; c += 1) {
    const cell = wsKeluar.getCell(barisSubTotalKeluar, c);
    if (c === 3) cell.value = "Sub Total";
    terapkanGayaSel(cell, { font: FONT_TEBAL });
  }
  const cellSubTotal = wsKeluar.getCell(barisSubTotalKeluar, 10);
  cellSubTotal.value = {
    formula: `SUM(${rentangItemKeluar.join(",")})`,
    result: totalKeluarNilai,
  };
  terapkanGayaSel(cellSubTotal, {
    font: FONT_TEBAL,
    horizontal: "right",
    numFmt: FORMAT_RP_EXCEL,
  });

  const cellCatatan = wsKeluar.getCell(barisSubTotalKeluar + 2, 3);
  cellCatatan.value = "bisa ditambahkan kolom sesuai kebutuhan";
  cellCatatan.font = FONT_TEBAL;

  // ==========================================================================
  // SHEET 3: RANCANGAN (kolom C..E mulai baris 3)
  // ==========================================================================
  const wsRancangan = wb.addWorksheet("Rancangan");
  wsRancangan.columns = [
    { width: 4 },
    { width: 4 },
    { width: 8 }, // C: No
    { width: 32 }, // D: Keterangan
    { width: 20 }, // E: Nominal
  ];

  wsRancangan.mergeCells("C3:E3");
  for (let c = 3; c <= 5; c += 1) {
    const cell = wsRancangan.getCell(3, c);
    if (c === 3) cell.value = "Rancangan";
    terapkanGayaSel(cell, { font: FONT_TEBAL, fill: FILL_KUNING_EMAS });
  }
  wsRancangan.getRow(3).height = 20;

  ["No", "Keterangan", "Nominal"].forEach((judul, idx) => {
    const cell = wsRancangan.getCell(4, 3 + idx);
    cell.value = judul;
    terapkanGayaSel(cell, { fill: FILL_SALMON_MUDA });
  });

  const labelSisaKas =
    kegiatan.kerja_sama && mitraNama
      ? `Sisa Masuk Kas HIMTEKBI & ${mitraNama}`
      : "Sisa Masuk Kas HIMTEKBI";
  const sisaNilai = totalMasukNilai - totalKeluarNilai;

  // Baris 5: Pemasukan
  wsRancangan.getCell(5, 3).value = 1;
  wsRancangan.getCell(5, 4).value = "Pemasukan";
  wsRancangan.getCell(5, 5).value = {
    formula: `Pemasukan!H${barisTotalMasuk}`,
    result: totalMasukNilai,
  };
  // Baris 6: Pengeluaran
  wsRancangan.getCell(6, 3).value = 2;
  wsRancangan.getCell(6, 4).value = "Pengeluaran";
  wsRancangan.getCell(6, 5).value = {
    formula: `Pengeluaran!J${barisSubTotalKeluar}`,
    result: totalKeluarNilai,
  };
  // Baris 7: Sisa Masuk Kas
  wsRancangan.getCell(7, 3).value = 3;
  wsRancangan.getCell(7, 4).value = labelSisaKas;
  wsRancangan.getCell(7, 5).value = {
    formula: "E5-E6",
    result: sisaNilai,
  };

  for (let r = 5; r <= 7; r += 1) {
    terapkanGayaSel(wsRancangan.getCell(r, 3), { horizontal: "center" });
    terapkanGayaSel(wsRancangan.getCell(r, 4), { horizontal: "center" });
    terapkanGayaSel(wsRancangan.getCell(r, 5), {
      horizontal: "right",
      numFmt: FORMAT_RP_EXCEL,
    });
  }

  // Baris 8: Sisa
  wsRancangan.mergeCells("C8:D8");
  wsRancangan.getCell(8, 3).value = "Sisa";
  terapkanGayaSel(wsRancangan.getCell(8, 3), { font: FONT_TEBAL });
  terapkanGayaSel(wsRancangan.getCell(8, 4), { font: FONT_TEBAL });
  wsRancangan.getCell(8, 5).value = {
    formula: "E5-E6-E7",
    result: 0,
  };
  terapkanGayaSel(wsRancangan.getCell(8, 5), {
    font: FONT_TEBAL,
    horizontal: "right",
    numFmt: FORMAT_RP_EXCEL,
  });

  const arrayBuffer = await wb.xlsx.writeBuffer();
  return Buffer.from(arrayBuffer);
}
