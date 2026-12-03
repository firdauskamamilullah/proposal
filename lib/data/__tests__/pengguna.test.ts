import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AKUN_DEMO_CONTOH } from "@/lib/auth/skema";
import {
  KATA_SANDI_DEFAULT_BARU,
  tambahPenggunaSkema,
  ubahKataSandiSkema,
} from "@/lib/validators/pengguna";
import {
  ambilDaftarPengguna,
  ambilKataSandiPreviewAkun,
  perbaruiPenggunaAdmin,
  tambahPenggunaAdmin,
  ubahKataSandiSendiri,
  ubahStatusAktifPenggunaAdmin,
} from "../pengguna";
import { bacaPreviewDatabase } from "../preview-store";

describe("Manajemen User (Admin) & Ubah Kata Sandi", () => {
  const storePath = path.join(
    process.cwd(),
    ".next",
    "himtekbi-preview-store.json",
  );
  let backupStore: string | null = null;

  beforeAll(() => {
    backupStore = fs.existsSync(storePath)
      ? fs.readFileSync(storePath, "utf8")
      : null;
    if (fs.existsSync(storePath)) fs.unlinkSync(storePath);
  });

  afterAll(() => {
    if (backupStore !== null) {
      fs.writeFileSync(storePath, backupStore, "utf8");
    } else if (fs.existsSync(storePath)) {
      fs.unlinkSync(storePath);
    }
  });

  it("memvalidasi skema peran (departemen wajib untuk koordinator) dan ubah kata sandi", () => {
    const tanpaDept = tambahPenggunaSkema.safeParse({
      nama: "Budi",
      email: "budi@himtekbi.org",
      peran: "koordinator_departemen",
      departemen_id: null,
    });
    expect(tanpaDept.success).toBe(false);

    const bemValid = tambahPenggunaSkema.safeParse({
      nama: "Ketua BEM Baru",
      email: "bem.baru@himtekbi.org",
      peran: "bem",
      departemen_id: null,
    });
    expect(bemValid.success).toBe(true);

    const sandiBeda = ubahKataSandiSkema.safeParse({
      kataSandiLama: "password123",
      kataSandiBaru: "sandibaru1",
      konfirmasiKataSandi: "tidaksama",
    });
    expect(sandiBeda.success).toBe(false);
  });

  it("menolak akses manajemen user untuk selain peran admin", async () => {
    const koordinator = AKUN_DEMO_CONTOH.find(
      (a) => a.peran === "koordinator_departemen",
    )!;
    const bph = AKUN_DEMO_CONTOH.find((a) => a.peran === "bph")!;

    expect(await ambilDaftarPengguna(koordinator)).toBeNull();
    expect(await ambilDaftarPengguna(bph)).toBeNull();

    const gagalTambah = await tambahPenggunaAdmin(koordinator, {
      nama: "Ilegal",
      email: "ilegal@himtekbi.org",
      peran: "bem",
      departemen_id: null,
    });
    expect(gagalTambah.sukses).toBe(false);
  });

  it("memungkinkan admin menambah semua peran dengan sandi awal password123, mengedit, menonaktifkan, dan user mengubah sandinya", async () => {
    const admin = AKUN_DEMO_CONTOH.find((a) => a.peran === "admin")!;
    const awal = await ambilDaftarPengguna(admin);
    expect(awal).not.toBeNull();

    // Tambah akun BEM baru (non-departemen)
    const buatBem = await tambahPenggunaAdmin(admin, {
      nama: "Ketua BEM 2026",
      email: "bem2026@himtekbi.contoh",
      nim: "220101010",
      prodi: "Bisnis Digital",
      no_hp: "08123456789",
      peran: "bem",
      departemen_id: null,
    });
    expect(buatBem.sukses).toBe(true);

    // Tambah koordinator departemen
    const deptPertama = awal!.daftarDepartemen[0]!.id;
    const buatKoord = await tambahPenggunaAdmin(admin, {
      nama: "Koord Baru",
      email: "koordbaru@himtekbi.contoh",
      peran: "koordinator_departemen",
      departemen_id: deptPertama,
    });
    expect(buatKoord.sukses).toBe(true);

    // Cek kata sandi default = password123
    const db = bacaPreviewDatabase();
    expect(ambilKataSandiPreviewAkun(db, "bem2026@himtekbi.contoh")).toBe(
      KATA_SANDI_DEFAULT_BARU,
    );
    const akunBem = db.anggota.find(
      (a) => a.email === "bem2026@himtekbi.contoh",
    )!;
    expect(akunBem.peran).toBe("bem");
    expect(akunBem.departemen_id).toBeNull();

    // Admin ubah peran akun BEM menjadi DPM
    const editRes = await perbaruiPenggunaAdmin(admin, {
      id: akunBem.id,
      nama: "Ketua DPM 2026",
      nim: "220101010",
      prodi: "Bisnis Digital",
      no_hp: "08123456789",
      peran: "dpm",
      departemen_id: null,
    });
    expect(editRes.sukses).toBe(true);

    // Admin tidak boleh menonaktifkan dirinya sendiri
    const nonaktifSendiri = await ubahStatusAktifPenggunaAdmin(
      admin,
      admin.anggotaId,
      false,
    );
    expect(nonaktifSendiri.sukses).toBe(false);

    // Admin bisa menonaktifkan lalu mengaktifkan kembali akun lain
    const nonaktif = await ubahStatusAktifPenggunaAdmin(admin, akunBem.id, false);
    expect(nonaktif.sukses).toBe(true);
    expect(
      bacaPreviewDatabase().anggota.find((a) => a.id === akunBem.id)?.aktif,
    ).toBe(false);

    const aktifLagi = await ubahStatusAktifPenggunaAdmin(admin, akunBem.id, true);
    expect(aktifLagi.sukses).toBe(true);

    // User mengganti kata sandi dari default password123 menjadi sandi baru
    const sesiBem = {
      anggotaId: akunBem.id,
      authUserId: null,
      nama: "Ketua DPM 2026",
      email: "bem2026@himtekbi.contoh",
      peran: "dpm" as const,
      departemenId: null,
      departemenNama: null,
      modeDemo: true,
    };

    const salahLama = await ubahKataSandiSendiri(sesiBem, {
      kataSandiLama: "salah123",
      kataSandiBaru: "sandibaru99",
      konfirmasiKataSandi: "sandibaru99",
    });
    expect(salahLama.sukses).toBe(false);

    const gantiSandi = await ubahKataSandiSendiri(sesiBem, {
      kataSandiLama: "password123",
      kataSandiBaru: "sandibaru99",
      konfirmasiKataSandi: "sandibaru99",
    });
    expect(gantiSandi.sukses).toBe(true);
    expect(
      ambilKataSandiPreviewAkun(
        bacaPreviewDatabase(),
        "bem2026@himtekbi.contoh",
      ),
    ).toBe("sandibaru99");
  });
});
