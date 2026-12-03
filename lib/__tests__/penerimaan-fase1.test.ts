import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AKUN_DEMO_CONTOH } from "@/lib/auth/skema";
import { ambilDetailProker, jalankanSimulasiBph } from "@/lib/data/detail";
import { ambilDataDashboard, buatProkerBaru } from "@/lib/data/proker";
import { ambilDataWizardProposal, simpanTahap1Wizard } from "@/lib/data/wizard";
import {
  simpanTahap6Wizard,
  simpanTahap7Wizard,
  submitProposalWizard,
} from "@/lib/data/wizard-m5";

describe("Uji Penerimaan Fase 1 (Bagian 8 & 13 PRD)", () => {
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

  it("mengisolasi proker baru Departemen PSDM dari Departemen Ristek (BR-2)", async () => {
    const ristek = AKUN_DEMO_CONTOH.find(
      (a) => a.email === "ristek@himtekbi.contoh",
    )!;
    const psdm = AKUN_DEMO_CONTOH.find(
      (a) => a.email === "psdm@himtekbi.contoh",
    )!;

    const buat = await buatProkerBaru(psdm, {
      nama: "Latihan Kepemimpinan PSDM",
      tema: "Membangun Integritas Pengurus",
      jenis: "Pelatihan/Workshop",
      kerja_sama: false,
      mitra_id: null,
      target_peserta: 50,
      periode: "2026/2027",
    });
    expect(buat.sukses).toBe(true);
    if (!buat.sukses) return;

    const dashPsdm = await ambilDataDashboard(psdm);
    const dashRistek = await ambilDataDashboard(ristek);
    expect(dashPsdm.daftarProker.some((p) => p.kegiatanId === buat.kegiatanId)).toBe(
      true,
    );
    expect(
      dashRistek.daftarProker.some((p) => p.kegiatanId === buat.kegiatanId),
    ).toBe(false);

    // Ristek tidak bisa membaca atau mengubah proker milik PSDM
    expect(await ambilDataWizardProposal(ristek, buat.kegiatanId)).toBeNull();
    expect(await ambilDetailProker(ristek, buat.kegiatanId)).toBeNull();
    const editLintas = await simpanTahap1Wizard(ristek, buat.kegiatanId, {
      nama: "Dibajak",
      tema: "Dibajak",
      jenis: "Sosial",
      kerja_sama: false,
      mitra_id: null,
      target_peserta: 10,
      periode: "2026/2027",
    });
    expect(editLintas.sukses).toBe(false);
  });

  it("mengunci form setelah submit (BR-1) dan menjaga snapshot versi v1 tidak berubah saat v2 dibuat (BR-5)", async () => {
    const ristek = AKUN_DEMO_CONTOH.find(
      (a) => a.email === "ristek@himtekbi.contoh",
    )!;
    const kegId = "50000000-0000-4000-8000-000000000001";

    await simpanTahap7Wizard(ristek, kegId, {
      persiapan: [],
      rundown: [
        {
          id: "jdl-r1",
          tanggal: "2026-10-05",
          jam_mulai: "08:00",
          jam_selesai: "10:00",
          acara: "Pembukaan",
          pj_panitia_id: null,
          pj_manual: "Panitia",
        },
      ],
    });

    const sub1 = await submitProposalWizard(ristek, kegId);
    expect(sub1).toEqual({ sukses: true, versiBaru: 1 });

    // BR-1: Ditolak saat status diajukan
    const editTerkunci = await simpanTahap6Wizard(ristek, kegId, { rabitem: [] });
    expect(editTerkunci.sukses).toBe(false);

    // Simulasi revisi membuka kembali form
    await jalankanSimulasiBph({
      kegiatanId: kegId,
      keputusan: "revisi",
      bagian: "Tahap 1 · Informasi Kegiatan",
      isi: "Tambahkan tahun pada judul.",
    });

    await simpanTahap1Wizard(ristek, kegId, {
      nama: "Tech to School & Aplikasi Komputer 2026",
      tema: "Membangun Literasi Digital Mahasiswa dan Pelajar",
      jenis: "Pelatihan/Workshop",
      kerja_sama: false,
      mitra_id: null,
      target_peserta: 40,
      periode: "2026/2027",
    });

    const sub2 = await submitProposalWizard(ristek, kegId);
    expect(sub2).toEqual({ sukses: true, versiBaru: 2 });

    const detail = await ambilDetailProker(ristek, kegId);
    const v1 = detail!.versiRiwayat.find((v) => v.versi === 1)!;
    const v2 = detail!.versiRiwayat.find((v) => v.versi === 2)!;
    expect((v1.snapshot.kegiatan as { nama: string }).nama).toBe(
      "Tech to School & Aplikasi Komputer",
    );
    expect((v2.snapshot.kegiatan as { nama: string }).nama).toBe(
      "Tech to School & Aplikasi Komputer 2026",
    );
  });
});
