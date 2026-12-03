import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const TABEL_BAGIAN_9 = [
  "departemen",
  "anggota",
  "pejabat",
  "organisasi_mitra",
  "kegiatan",
  "dokumen",
  "dokumen_versi",
  "penandatangan",
  "panitia",
  "jadwal",
  "rabitem",
  "lampiran",
  "komentar",
  "persetujuan",
  "riwayat_aktivitas",
  "notifikasi",
] as const;

describe("Kelengkapan migrasi SQL Milestone M1 (Bagian 9 & 10 PRD)", () => {
  const migrasiDir = path.resolve(process.cwd(), "supabase/migrations");
  const skemaSql = fs.readFileSync(path.join(migrasiDir, "0001_skema_awal.sql"), "utf8");
  const rlsSql = fs.readFileSync(path.join(migrasiDir, "0002_kebijakan_rls.sql"), "utf8");
  const storageSql = fs.readFileSync(path.join(migrasiDir, "0003_storage_lampiran.sql"), "utf8");

  it("mendefinisikan seluruh 16 tabel persis seperti Bagian 9 PRD", () => {
    for (const tabel of TABEL_BAGIAN_9) {
      expect(skemaSql).toContain(`create table public.${tabel} (`);
    }
  });

  it("mengaktifkan RLS di seluruh 16 tabel dan menyediakan minimal 1 kebijakan per tabel", () => {
    for (const tabel of TABEL_BAGIAN_9) {
      expect(rlsSql).toContain(`alter table public.${tabel} enable row level security;`);
      expect(rlsSql).toContain(`on public.${tabel}`);
    }
  });

  it("tidak menyimpan kolom total di rabitem (BR-4) dan menggunakan harga bigint", () => {
    const match = skemaSql.match(/create table public\.rabitem \(([\s\S]*?)\);/);
    expect(match).not.toBeNull();
    const kolomRab = match?.[1] ?? "";
    expect(kolomRab).toContain("harga bigint");
    expect(kolomRab).not.toMatch(/\btotal\b/);
  });

  it("mengonfigurasi bucket privat lampiran maksimal 5 MB dan JPG/PNG/PDF (BR-10)", () => {
    expect(storageSql).toContain("'lampiran'");
    expect(storageSql).toContain("5242880");
    expect(storageSql).toContain("image/jpeg");
    expect(storageSql).toContain("image/png");
    expect(storageSql).toContain("application/pdf");
  });
});
