import fs from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { AKUN_DEMO_CONTOH } from "@/lib/auth/skema";
import {
  ambilDetailProker,
  ambilNotifikasiPengguna,
  balasKomentarProposal,
  jalankanSimulasiBph,
  tandaiKomentarSelesai,
  tandaiNotifikasiDibaca,
} from "../detail";
import { hitungLangkahAktifStatus } from "../detail-helpers";
import { simpanTahap7Wizard, submitProposalWizard } from "../wizard-m5";

describe("Status, Versi, Komentar, Revisi, Notifikasi, & Simulasi BPH (M6)", () => {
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

  it("memetakan langkah stepper 7 tahap dengan benar", () => {
    expect(hitungLangkahAktifStatus("draft", "departemen")).toBe(1);
    expect(hitungLangkahAktifStatus("revisi", "bph")).toBe(1);
    expect(hitungLangkahAktifStatus("diajukan", "bph")).toBe(2);
    expect(hitungLangkahAktifStatus("diajukan", "bem")).toBe(3);
    expect(hitungLangkahAktifStatus("diajukan", "dpm")).toBe(4);
    expect(hitungLangkahAktifStatus("diajukan", "kemahasiswaan")).toBe(5);
    expect(hitungLangkahAktifStatus("disetujui", "kemahasiswaan")).toBe(6);
    expect(hitungLangkahAktifStatus("selesai", "kemahasiswaan")).toBe(7);
  });

  it("menjalankan siklus penuh v1 -> simulasi revisi BPH -> balas/selesai -> ajukan ulang v2", async () => {
    const ristek = AKUN_DEMO_CONTOH.find(
      (a) => a.email === "ristek@himtekbi.contoh",
    )!;
    const kegId = "50000000-0000-4000-8000-000000000001";

    // 1. Lengkapi rundown lalu ajukan v1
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

    // 2. Simulasi BPH meminta revisi dengan komentar
    const simRev = await jalankanSimulasiBph({
      kegiatanId: kegId,
      keputusan: "revisi",
      bagian: "Tahap 6 · RAB",
      isi: "Mohon perjelas rincian snack peserta.",
    });
    expect(simRev.sukses).toBe(true);

    const detailRevisi = await ambilDetailProker(ristek, kegId);
    expect(detailRevisi).not.toBeNull();
    expect(detailRevisi!.proposal.dokumen.status).toBe("revisi");
    expect(detailRevisi!.proposal.bisaEdit).toBe(true);
    expect(detailRevisi!.komentar).toHaveLength(1);
    expect(detailRevisi!.versiRiwayat).toHaveLength(1);

    // 3. Notifikasi revisi diterima oleh Koordinator Ristek
    const notifAwal = await ambilNotifikasiPengguna(ristek);
    expect(notifAwal.some((n) => n.jenis === "revisi_diminta" && !n.dibaca)).toBe(
      true,
    );
    await tandaiNotifikasiDibaca(ristek);
    const notifSesudah = await ambilNotifikasiPengguna(ristek);
    expect(notifSesudah.every((n) => n.dibaca)).toBe(true);

    // 4. Departemen membalas & menandai komentar selesai, lalu mengajukan ulang -> v2
    const komentarId = detailRevisi!.komentar[0]!.id;
    const dokId = detailRevisi!.proposal.dokumen.id;
    await balasKomentarProposal(ristek, {
      dokumenId: dokId,
      indukId: komentarId,
      isi: "Sudah kami perbaiki sesuai arahan BPH.",
    });
    await tandaiKomentarSelesai(ristek, komentarId, true);

    const sub2 = await submitProposalWizard(ristek, kegId);
    expect(sub2).toEqual({ sukses: true, versiBaru: 2 });

    const detailAkhir = await ambilDetailProker(ristek, kegId);
    expect(detailAkhir!.proposal.dokumen.status).toBe("diajukan");
    expect(detailAkhir!.proposal.dokumen.versi).toBe(2);
    expect(detailAkhir!.versiRiwayat.map((v) => v.versi)).toEqual([2, 1]);
    expect(
      detailAkhir!.riwayatAktivitas.some((r) => r.aksi === "mengajukan_ulang"),
    ).toBe(true);
  });
});
