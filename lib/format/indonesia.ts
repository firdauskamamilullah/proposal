/**
 * Helper pemformatan Bahasa Indonesia & zona waktu Asia/Jakarta
 * sesuai PRD Bagian 5, 7.3 (Tahap 6), dan 11.
 */

export const ZONA_WAKTU = "Asia/Jakarta";

const pemformatAngkaId = new Intl.NumberFormat("id-ID", {
  maximumFractionDigits: 0,
});

const pemformatTanggalLengkap = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: ZONA_WAKTU,
});

const pemformatTanggalPendek = new Intl.DateTimeFormat("id-ID", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: ZONA_WAKTU,
});

/**
 * Memformat bilangan bulat rupiah menjadi "Rp. 200.000".
 * Bilangan negatif ditampilkan sebagai "-Rp. 200.000".
 */
export function formatRupiah(nominal: number | bigint): string {
  const nilai = typeof nominal === "bigint" ? nominal : Math.trunc(nominal);
  const negatif = nilai < 0;
  const absolut = negatif ? -nilai : nilai;
  const angka = pemformatAngkaId.format(absolut);
  return `${negatif ? "-" : ""}Rp. ${angka}`;
}

/**
 * Menghitung total baris RAB (jumlah * harga) dalam bilangan bulat rupiah.
 * Total tidak pernah disimpan di database (BR-4).
 */
export function hitungTotalItemRab(jumlah: number, harga: number): number {
  const j = Number.isFinite(jumlah) ? Math.trunc(jumlah) : 0;
  const h = Number.isFinite(harga) ? Math.trunc(harga) : 0;
  return j * h;
}

/**
 * Memformat tanggal ke gaya "Senin, 5 Oktober 2026" di zona waktu Asia/Jakarta.
 */
export function formatTanggalIndonesia(tanggal: Date | string): string {
  const d = typeof tanggal === "string" ? new Date(tanggal) : tanggal;
  return pemformatTanggalLengkap.format(d);
}

/**
 * Memformat tanggal ke gaya ringkas "5 Okt 2026" di zona waktu Asia/Jakarta.
 */
export function formatTanggalPendek(tanggal: Date | string): string {
  const d = typeof tanggal === "string" ? new Date(tanggal) : tanggal;
  return pemformatTanggalPendek.format(d);
}
