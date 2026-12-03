import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { AKUN_DEMO_CONTOH } from "@/lib/auth/skema";
import {
  ambilDataDashboard,
  hitungRingkasanProker,
  saringDaftarProker,
  type RingkasanProkerItem,
} from "../proker";

const CONTOH_PROKER: RingkasanProkerItem[] = [
  {
    kegiatanId: "1",
    dokumenId: "d1",
    departemenId: "dep1",
    departemenNama: "Ristek",
    nama: "Tech to School",
    tema: "Literasi Digital",
    jenis: "Pelatihan/Workshop",
    kerjaSama: false,
    status: "draft",
    tahap: "departemen",
    versi: 0,
    tahapFormTerakhir: 3,
    diperbaruiPada: "2026-12-01T10:00:00+07:00",
    komentarBelumSelesai: 0,
  },
  {
    kegiatanId: "2",
    dokumenId: "d2",
    departemenId: "dep1",
    departemenNama: "Ristek",
    nama: "Webinar Siber",
    tema: "Keamanan Akun",
    jenis: "Seminar/Webinar",
    kerjaSama: true,
    status: "revisi",
    tahap: "bph",
    versi: 1,
    tahapFormTerakhir: 6,
    diperbaruiPada: "2026-12-02T10:00:00+07:00",
    komentarBelumSelesai: 2,
  },
  {
    kegiatanId: "3",
    dokumenId: "d3",
    departemenId: "dep1",
    departemenNama: "Ristek",
    nama: "Kunjungan Tech Hub",
    tema: "Rekayasa Perangkat Lunak",
    jenis: "Kunjungan/Studi Banding",
    kerjaSama: false,
    status: "diajukan",
    tahap: "bph",
    versi: 1,
    tahapFormTerakhir: 10,
    diperbaruiPada: "2026-11-30T10:00:00+07:00",
    komentarBelumSelesai: 0,
  },
  {
    kegiatanId: "4",
    dokumenId: "d4",
    departemenId: "dep1",
    departemenNama: "Ristek",
    nama: "Bakti Sosial",
    tema: "Berbagi",
    jenis: "Sosial",
    kerjaSama: false,
    status: "selesai",
    tahap: "kemahasiswaan",
    versi: 2,
    tahapFormTerakhir: 10,
    diperbaruiPada: "2026-11-20T10:00:00+07:00",
    komentarBelumSelesai: 0,
  },
];

describe("Dashboard Departemen — Ringkasan, Penyaringan, & Isolasi (M3)", () => {
  it("menghitung jumlah status dan total komentar revisi belum selesai", () => {
    const ringkasan = hitungRingkasanProker(CONTOH_PROKER);
    expect(ringkasan).toEqual({
      draft: 1,
      menungguBph: 1,
      perluRevisi: 1,
      komentarBelumSelesai: 2,
      selesai: 1,
    });
  });

  it("menyaring proker berdasarkan status dan pencarian nama", () => {
    expect(
      saringDaftarProker(CONTOH_PROKER, { status: "revisi", kataKunci: "" }),
    ).toHaveLength(1);

    const cari = saringDaftarProker(CONTOH_PROKER, {
      status: "semua",
      kataKunci: "siber",
    });
    expect(cari).toHaveLength(1);
    expect(cari[0]?.nama).toBe("Webinar Siber");
  });

  it("mengisolasi proker antar departemen (BR-2)", async () => {
    const storePath = path.join(
      process.cwd(),
      ".next",
      "himtekbi-preview-store.json",
    );
    const backup = fs.existsSync(storePath)
      ? fs.readFileSync(storePath, "utf8")
      : null;
    if (fs.existsSync(storePath)) fs.unlinkSync(storePath);

    try {
      const ristek = AKUN_DEMO_CONTOH.find(
        (a) => a.email === "ristek@himtekbi.contoh",
      )!;
      const psdm = AKUN_DEMO_CONTOH.find(
        (a) => a.email === "psdm@himtekbi.contoh",
      )!;

      const dataRistek = await ambilDataDashboard(ristek);
      const dataPsdm = await ambilDataDashboard(psdm);

      expect(dataRistek.daftarProker.length).toBeGreaterThan(0);
      expect(
        dataRistek.daftarProker.every(
          (p) => p.departemenId === ristek.departemenId,
        ),
      ).toBe(true);
      expect(
        dataPsdm.daftarProker.every((p) => p.departemenId === psdm.departemenId),
      ).toBe(true);
      expect(dataPsdm.daftarProker.length).toBe(0);
    } finally {
      if (backup !== null) {
        fs.writeFileSync(storePath, backup, "utf8");
      } else if (fs.existsSync(storePath)) {
        fs.unlinkSync(storePath);
      }
    }
  });
});
