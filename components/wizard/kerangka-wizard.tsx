"use client";

import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronRight,
  Cloud,
  CloudOff,
  Loader2,
  Lock,
} from "lucide-react";
import Link from "next/link";
import { Fragment, useMemo, useState } from "react";
import {
  aksiCatatTahapWizard,
  aksiSimpanTahap1,
  aksiSimpanTahap2,
  aksiSimpanTahap3,
  aksiSimpanTahap4,
  aksiSimpanTahap5,
  aksiSimpanTahap6,
  aksiSimpanTahap7,
} from "@/app/actions/wizard";
import { LencanaStatus } from "@/components/dashboard/lencana-status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Tahap1Informasi, type StateTahap1 } from "@/components/wizard/tahap-1-informasi";
import { Tahap2TandaTangan, type StateTahap2 } from "@/components/wizard/tahap-2-ttd";
import { Tahap3Narasi, type StateTahap3 } from "@/components/wizard/tahap-3-narasi";
import { Tahap4Waktu, type BarisPelaksanaan } from "@/components/wizard/tahap-4-waktu";
import { Tahap5Panitia } from "@/components/wizard/tahap-5-panitia";
import { Tahap6Rab } from "@/components/wizard/tahap-6-rab";
import {
  Tahap7Acara,
  type BarisPersiapan,
  type BarisRundown,
} from "@/components/wizard/tahap-7-acara";
import { Tahap8Lampiran } from "@/components/wizard/tahap-8-lampiran";
import { Tahap9Review } from "@/components/wizard/tahap-9-review";
import { Tahap10Submit } from "@/components/wizard/tahap-10-submit";
import { useAutosave } from "@/components/wizard/use-autosave";
import {
  DAFTAR_TAHAP_WIZARD,
  normalisasiTahapWizard,
  type DataWizardProposal,
} from "@/lib/data/wizard-helpers";
import { susunLinimasaOtomatis } from "@/lib/data/wizard-m5-helpers";
import type {
  Dokumen,
  Jadwal,
  Kegiatan,
  Lampiran,
  Panitia,
  RabItem,
} from "@/lib/types/database";
import {
  tahap1Skema,
  tahap2Skema,
  tahap3Skema,
  tahap4Skema,
  tahap5Skema,
} from "@/lib/validators/wizard";
import { tahap6Skema, tahap7Skema } from "@/lib/validators/wizard-m5";

interface KerangkaWizardProps {
  awal: DataWizardProposal;
  bolehEditSteering: boolean;
}

export function KerangkaWizard({
  awal,
  bolehEditSteering,
}: KerangkaWizardProps) {
  const tahapAwal = normalisasiTahapWizard(awal.dokumen.tahap_form_terakhir);
  const [tahapAktif, setTahapAktif] = useState<number>(tahapAwal);
  const [tahapTerbuka, setTahapTerbuka] = useState<number>(tahapAwal);

  const [state1, setState1] = useState<StateTahap1>({
    nama: awal.kegiatan.nama,
    tema: awal.kegiatan.tema,
    jenis: awal.kegiatan.jenis,
    kerja_sama: awal.kegiatan.kerja_sama,
    mitra_id: awal.kegiatan.mitra_id,
    target_peserta: awal.kegiatan.target_peserta,
    periode: awal.kegiatan.periode,
  });
  const [galat1, setGalat1] = useState<
    Partial<Record<keyof StateTahap1, string>>
  >({});

  const [state2, setState2] = useState<StateTahap2>({
    ketua_pelaksana_id: awal.kegiatan.ketua_pelaksana_id,
    sertakan_dekan: awal.penandatangan.some((p) =>
      p.jabatan.toLowerCase().includes("dekan"),
    ),
    penandatangan: awal.penandatangan,
  });
  const [galat2, setGalat2] = useState<string | undefined>();

  const [state3, setState3] = useState<StateTahap3>({
    latar_belakang: awal.dokumen.isi.latar_belakang ?? "",
    tujuan:
      awal.dokumen.isi.tujuan && awal.dokumen.isi.tujuan.length > 0
        ? awal.dokumen.isi.tujuan
        : [""],
    sasaran: awal.dokumen.isi.sasaran ?? "",
    target_peserta: awal.kegiatan.target_peserta,
  });
  const [galat3, setGalat3] = useState<
    Partial<Record<keyof StateTahap3, string>>
  >({});

  const [state4, setState4] = useState<BarisPelaksanaan[]>(() => {
    const pelaksanaan = awal.jadwal
      .filter((j) => j.jenis === "pelaksanaan")
      .map((j) => ({
        id: j.id,
        tanggal: j.tanggal,
        jam_mulai: j.jam_mulai ?? "08:00",
        jam_selesai: j.jam_selesai ?? "12:00",
        tempat: j.tempat ?? "",
      }));
    return pelaksanaan.length > 0
      ? pelaksanaan
      : [
          {
            id: "baru-1",
            tanggal: "2026-10-05",
            jam_mulai: "08:00",
            jam_selesai: "12:00",
            tempat: "",
          },
        ];
  });
  const [galat4, setGalat4] = useState<string | undefined>();

  const [state5, setState5] = useState<Panitia[]>(awal.panitia);
  const [state6, setState6] = useState<RabItem[]>(awal.rabitem);

  const [state7, setState7] = useState<{
    persiapan: BarisPersiapan[];
    rundown: BarisRundown[];
  }>(() => ({
    persiapan: awal.jadwal
      .filter((j) => j.jenis === "persiapan")
      .map((j) => ({
        id: j.id,
        tanggal: j.tanggal,
        acara: j.acara,
        keterangan: j.keterangan ?? "",
      })),
    rundown: awal.jadwal
      .filter((j) => j.jenis === "rundown")
      .map((j) => ({
        id: j.id,
        tanggal: j.tanggal,
        jam_mulai: j.jam_mulai ?? "08:00",
        jam_selesai: j.jam_selesai ?? "09:00",
        acara: j.acara,
        pj_panitia_id: j.pj_panitia_id,
        pj_manual: j.pj_manual,
      })),
  }));

  const [state8, setState8] = useState<Lampiran[]>(awal.lampiran);

  const { statusSimpan, pesanGalat, jadwalkanAutosave, simpanSekarang } =
    useAutosave(awal.bisaEdit);

  const mitraTerpilih =
    awal.daftarMitra.find((m) => m.id === state1.mitra_id) ?? null;

  const komentarAktif = awal.komentar.filter(
    (k) => !k.selesai && k.induk_id === null,
  );

  // Gabungan jadwal terkini (Tahap 4 + Tahap 7) untuk Linimasa, Review, & Submit
  const jadwalGabungan: Jadwal[] = useMemo(
    () => [
      ...state7.persiapan.map((p) => ({
        id: p.id,
        kegiatan_id: awal.kegiatan.id,
        jenis: "persiapan" as const,
        tanggal: p.tanggal,
        jam_mulai: null,
        jam_selesai: null,
        tempat: null,
        acara: p.acara,
        keterangan: p.keterangan,
        pj_panitia_id: null,
        pj_manual: null,
      })),
      ...state4.map((j) => ({
        id: j.id,
        kegiatan_id: awal.kegiatan.id,
        jenis: "pelaksanaan" as const,
        tanggal: j.tanggal,
        jam_mulai: j.jam_mulai,
        jam_selesai: j.jam_selesai,
        tempat: j.tempat,
        acara: "Pelaksanaan Utama",
        keterangan: null,
        pj_panitia_id: null,
        pj_manual: null,
      })),
      ...state7.rundown.map((r) => ({
        id: r.id,
        kegiatan_id: awal.kegiatan.id,
        jenis: "rundown" as const,
        tanggal: r.tanggal,
        jam_mulai: r.jam_mulai,
        jam_selesai: r.jam_selesai,
        tempat: null,
        acara: r.acara,
        keterangan: null,
        pj_panitia_id: r.pj_panitia_id,
        pj_manual: r.pj_manual,
      })),
    ],
    [awal.kegiatan.id, state4, state7],
  );

  const linimasa = useMemo(
    () => susunLinimasaOtomatis(jadwalGabungan),
    [jadwalGabungan],
  );

  const kegiatanTerkini: Kegiatan = useMemo(
    () => ({
      ...awal.kegiatan,
      nama: state1.nama,
      tema: state1.tema,
      jenis: state1.jenis,
      kerja_sama: state1.kerja_sama,
      mitra_id: state1.kerja_sama ? state1.mitra_id : null,
      target_peserta: state3.target_peserta,
      periode: state1.periode,
      ketua_pelaksana_id: state2.ketua_pelaksana_id,
    }),
    [awal.kegiatan, state1, state2.ketua_pelaksana_id, state3.target_peserta],
  );

  const dokumenTerkini: Dokumen = useMemo(
    () => ({
      ...awal.dokumen,
      isi: {
        latar_belakang: state3.latar_belakang,
        tujuan: state3.tujuan,
        sasaran: state3.sasaran,
      },
    }),
    [awal.dokumen, state3],
  );

  const validasiDanSimpanTahap = async (tahap: number): Promise<boolean> => {
    if (!awal.bisaEdit) return true;

    if (tahap === 1) {
      const cek1 = tahap1Skema.safeParse(state1);
      if (!cek1.success) {
        const peta: Partial<Record<keyof StateTahap1, string>> = {};
        for (const issue of cek1.error.issues) {
          const kunci = issue.path[0] as keyof StateTahap1 | undefined;
          if (kunci) peta[kunci] = issue.message;
        }
        setGalat1(peta);
        return false;
      }
      setGalat1({});

      const cek2 = tahap2Skema.safeParse(state2);
      if (!cek2.success) {
        setGalat2(cek2.error.issues[0]?.message ?? "Lengkapi bagian pengesahan & TTD.");
        return false;
      }
      setGalat2(undefined);

      const ok1 = await simpanSekarang(() => aksiSimpanTahap1(awal.kegiatan.id, state1));
      if (!ok1) return false;
      return simpanSekarang(() => aksiSimpanTahap2(awal.kegiatan.id, state2));
    }

    if (tahap === 2) {
      const cek3 = tahap3Skema.safeParse(state3);
      if (!cek3.success) {
        const peta: Partial<Record<keyof StateTahap3, string>> = {};
        for (const issue of cek3.error.issues) {
          const kunci = issue.path[0] as keyof StateTahap3 | undefined;
          if (kunci) peta[kunci] = issue.message;
        }
        setGalat3(peta);
        return false;
      }
      setGalat3({});

      const cek4 = tahap4Skema.safeParse({ jadwal_pelaksanaan: state4 });
      if (!cek4.success) {
        setGalat4(cek4.error.issues[0]?.message ?? "Lengkapi waktu & tempat pelaksanaan.");
        return false;
      }
      setGalat4(undefined);

      const ok3 = await simpanSekarang(() => aksiSimpanTahap3(awal.kegiatan.id, state3));
      if (!ok3) return false;
      return simpanSekarang(() =>
        aksiSimpanTahap4(awal.kegiatan.id, { jadwal_pelaksanaan: state4 }),
      );
    }

    if (tahap === 3) {
      const cek5 = tahap5Skema.safeParse({ panitia: state5 });
      if (!cek5.success) return false;
      const cek6 = tahap6Skema.safeParse({ rabitem: state6 });
      if (!cek6.success) return false;

      const ok5 = await simpanSekarang(() =>
        aksiSimpanTahap5(awal.kegiatan.id, { panitia: state5 }),
      );
      if (!ok5) return false;
      return simpanSekarang(() =>
        aksiSimpanTahap6(awal.kegiatan.id, { rabitem: state6 }),
      );
    }

    if (tahap === 4) {
      const cek7 = tahap7Skema.safeParse(state7);
      if (!cek7.success) return false;
      return simpanSekarang(() => aksiSimpanTahap7(awal.kegiatan.id, state7));
    }

    return true;
  };

  const pindahKeTahap = async (tujuan: number) => {
    const tujuanNormal = normalisasiTahapWizard(tujuan);
    if (tujuanNormal < 1 || tujuanNormal > 5 || tujuanNormal === tahapAktif) return;
    if (tujuanNormal > tahapAktif) {
      const ok = await validasiDanSimpanTahap(tahapAktif);
      if (!ok) return;
    } else if (awal.bisaEdit) {
      await simpanSekarang();
    }
    setTahapAktif(tujuanNormal);
    setTahapTerbuka((t) => Math.max(t, tujuanNormal));
    if (awal.bisaEdit) {
      void aksiCatatTahapWizard(awal.kegiatan.id, tujuanNormal);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const labelTahapSekarang =
    DAFTAR_TAHAP_WIZARD.find((t) => t.nomor === tahapAktif)?.judul ?? "";

  return (
    <div className="space-y-5 pb-24 print:m-0 print:space-y-0 print:p-0 sm:pb-8">
      {/* Header & Navigasi Kembali */}
      <div className="flex flex-col gap-3 print:hidden sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Link
            href="/dashboard"
            className="inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Kembali ke Dashboard
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {state1.nama || awal.kegiatan.nama}
            </h1>
            <LencanaStatus status={awal.dokumen.status} />
          </div>
        </div>

        {/* Status Autosave (Desktop) */}
        <div className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
          {statusSimpan === "menyimpan" ? (
            <>
              <Loader2 className="size-3.5 animate-spin" />
              <span>Menyimpan…</span>
            </>
          ) : statusSimpan === "tersimpan" ? (
            <>
              <CheckCircle2 className="size-3.5 text-primary" />
              <span className="text-foreground">Tersimpan</span>
            </>
          ) : statusSimpan === "gagal" ? (
            <button
              type="button"
              onClick={() => void simpanSekarang()}
              className="inline-flex min-h-11 items-center gap-1.5 font-medium text-destructive underline"
            >
              <CloudOff className="size-3.5" />
              Gagal — Coba simpan ulang
            </button>
          ) : (
            <>
              <Cloud className="size-3.5" />
              <span>Autosave aktif</span>
            </>
          )}
        </div>
      </div>

      {/* Peringatan Baca-Saja bila status bukan draft/revisi */}
      {!awal.bisaEdit ? (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-border bg-muted/60 p-3.5 text-sm text-muted-foreground print:hidden"
        >
          <Lock className="size-4 shrink-0 text-foreground" aria-hidden="true" />
          <span>
            Dokumen berstatus <strong>{awal.dokumen.status}</strong> sehingga dalam
            mode baca saja (tidak dapat diubah).
          </span>
        </div>
      ) : null}

      {/* Penanda Komentar Revisi (PRD 7.5) */}
      {awal.dokumen.status === "revisi" && komentarAktif.length > 0 ? (
        <div
          className="space-y-1.5 rounded-xl border p-3.5 text-xs print:hidden"
          style={{
            backgroundColor: "var(--status-revisi-bg)",
            color: "var(--status-revisi-fg)",
            borderColor: "currentColor",
          }}
        >
          <p className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="size-4" aria-hidden="true" />
            Catatan Revisi ({komentarAktif.length} belum selesai)
          </p>
          <ul className="list-disc space-y-1 pl-5">
            {komentarAktif.map((k) => (
              <li key={k.id}>
                <strong>{k.bagian}:</strong> {k.isi}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {/* Stepper Ikon Lingkaran 5 Tahap: tegas menunjukkan posisi aktif */}
      <div className="rounded-xl border border-border bg-card px-4 py-4 shadow-xs print:hidden sm:px-6 sm:py-5">
        <div className="mb-3 flex items-center justify-between gap-2 text-xs sm:hidden">
          <span className="font-semibold text-foreground">
            Tahap {tahapAktif} dari 5 · {labelTahapSekarang}
          </span>
          <span className="font-semibold text-primary">
            {tahapAktif * 20}%
          </span>
        </div>

        <nav aria-label="Tahapan proposal" className="overflow-x-auto pb-1">
          <ol className="mx-auto flex min-w-max items-start justify-between gap-1 sm:w-full sm:gap-2">
            {DAFTAR_TAHAP_WIZARD.map((t, idx) => {
              const aktif = t.nomor === tahapAktif;
              const selesai = t.nomor < tahapAktif;
              const terbuka = t.nomor <= tahapTerbuka;

              return (
                <Fragment key={t.nomor}>
                  <li className="flex flex-1 flex-col items-center">
                    <button
                      type="button"
                      disabled={!terbuka}
                      onClick={() => void pindahKeTahap(t.nomor)}
                      aria-current={aktif ? "step" : undefined}
                      className={`group flex min-h-11 flex-col items-center gap-2 rounded-xl px-2 py-1 text-center transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        terbuka ? "cursor-pointer" : "cursor-not-allowed opacity-60"
                      }`}
                    >
                      <span
                        className={`flex size-10 items-center justify-center rounded-full text-sm font-bold transition-all sm:size-11 ${
                          aktif
                            ? "bg-primary text-primary-foreground ring-4 ring-primary/25 shadow-sm scale-105"
                            : selesai
                              ? "border-2 border-primary bg-accent text-accent-foreground group-hover:bg-primary/15"
                              : terbuka
                                ? "border-2 border-border bg-secondary text-foreground group-hover:border-primary/50"
                                : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {selesai ? (
                          <Check className="size-5 stroke-[2.5]" aria-hidden="true" />
                        ) : (
                          t.nomor
                        )}
                      </span>
                      <span
                        className={`max-w-[110px] text-xs leading-tight sm:max-w-none ${
                          aktif
                            ? "font-bold text-primary"
                            : selesai
                              ? "font-semibold text-foreground"
                              : "font-medium text-muted-foreground"
                        }`}
                      >
                        {t.judul}
                      </span>
                    </button>
                  </li>

                  {idx < DAFTAR_TAHAP_WIZARD.length - 1 ? (
                    <li
                      aria-hidden="true"
                      className="flex items-center pt-4 sm:pt-4.5"
                    >
                      <ChevronRight
                        className={`size-4 shrink-0 sm:size-5 ${
                          t.nomor < tahapAktif
                            ? "text-primary"
                            : "text-muted-foreground/60"
                        }`}
                      />
                    </li>
                  ) : null}
                </Fragment>
              );
            })}
          </ol>
        </nav>
      </div>

      {/* Konten Tahap Aktif */}
      <Card className="print:block print:gap-0 print:overflow-visible print:rounded-none print:border-0 print:bg-transparent print:py-0 print:shadow-none print:ring-0">
        <CardHeader className="print:hidden">
          <div className="flex items-center justify-between gap-2">
            <div>
              <CardTitle>
                Tahap {tahapAktif} dari 5: {labelTahapSekarang}
              </CardTitle>
              <CardDescription>
                {tahapAktif <= 3
                  ? "Perubahan tersimpan otomatis setelah jeda 2 detik."
                  : tahapAktif === 4
                    ? "Susun rundown acara serta unggah lampiran JPG, PNG, atau PDF maks. 5 MB."
                    : "Periksa pratinjau dokumen A4, unduh/cetak PDF, lalu ajukan ke BPH."}
              </CardDescription>
            </div>
            <Badge variant="outline">v{awal.dokumen.versi}</Badge>
          </div>
        </CardHeader>

        <CardContent className="print:p-0">
          {tahapAktif === 1 ? (
            <div className="space-y-8">
              <div className="space-y-3">
                <div className="border-b border-border pb-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    Bagian 1 · Informasi Kegiatan
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Lengkapi identitas kegiatan, jenis program, dan mitra jika kerja sama.
                  </p>
                </div>
                <Tahap1Informasi
                  nilai={state1}
                  departemenNama={awal.departemenNama}
                  daftarMitra={awal.daftarMitra}
                  bisaEdit={awal.bisaEdit}
                  galat={galat1}
                  onUbah={(baru) => {
                    setState1(baru);
                    setState3((s3) => ({ ...s3, target_peserta: baru.target_peserta }));
                    if (tahap1Skema.safeParse(baru).success) {
                      jadwalkanAutosave(() =>
                        aksiSimpanTahap1(awal.kegiatan.id, baru),
                      );
                    }
                  }}
                />
              </div>

              <div className="space-y-3 border-t border-border pt-6">
                <div className="border-b border-border pb-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    Bagian 2 · Persetujuan &amp; Tanda Tangan
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Tetapkan Ketua Pelaksana dan periksa susunan penandatangan lembar pengesahan.
                  </p>
                </div>
                <Tahap2TandaTangan
                  dokumenId={awal.dokumen.id}
                  nilai={state2}
                  kerjaSama={state1.kerja_sama}
                  mitra={mitraTerpilih}
                  daftarAnggota={awal.daftarAnggota}
                  daftarPejabat={awal.daftarPejabat}
                  bisaEdit={awal.bisaEdit}
                  galatKetua={galat2}
                  onUbah={(baru) => {
                    setState2(baru);
                    const ketua = awal.daftarAnggota.find(
                      (a) => a.id === baru.ketua_pelaksana_id,
                    );
                    if (ketua) {
                      setState5((panitiaLama) => {
                        const idx = panitiaLama.findIndex(
                          (p) =>
                            p.kelompok === "inti" &&
                            p.jabatan.toLowerCase() === "ketua pelaksana",
                        );
                        const barisKetua: Panitia = {
                          id: idx >= 0 ? panitiaLama[idx]!.id : "pan-ketua",
                          kegiatan_id: awal.kegiatan.id,
                          anggota_id: ketua.id,
                          nama: ketua.nama,
                          identitas: ketua.nim ?? "",
                          prodi: ketua.prodi ?? "",
                          kelompok: "inti",
                          sie: null,
                          jabatan: "Ketua Pelaksana",
                          urutan: idx >= 0 ? panitiaLama[idx]!.urutan : 5,
                          dapat_sertifikat: true,
                        };
                        if (idx >= 0) {
                          return panitiaLama.map((p, i) => (i === idx ? barisKetua : p));
                        }
                        return [...panitiaLama, barisKetua];
                      });
                    }
                    if (tahap2Skema.safeParse(baru).success) {
                      jadwalkanAutosave(() =>
                        aksiSimpanTahap2(awal.kegiatan.id, baru),
                      );
                    }
                  }}
                />
              </div>
            </div>
          ) : tahapAktif === 2 ? (
            <div className="space-y-8">
              <div className="space-y-3">
                <div className="border-b border-border pb-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    Bagian 1 · Latar Belakang, Tujuan, dan Sasaran
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Uraikan urgensi kegiatan, daftar tujuan, sasaran peserta, dan perkiraan jumlah peserta.
                  </p>
                </div>
                <Tahap3Narasi
                  nilai={state3}
                  bisaEdit={awal.bisaEdit}
                  galat={galat3}
                  onUbah={(baru) => {
                    setState3(baru);
                    setState1((s1) => ({ ...s1, target_peserta: baru.target_peserta }));
                    if (tahap3Skema.safeParse(baru).success) {
                      jadwalkanAutosave(() =>
                        aksiSimpanTahap3(awal.kegiatan.id, baru),
                      );
                    }
                  }}
                />
              </div>

              <div className="space-y-3 border-t border-border pt-6">
                <div className="border-b border-border pb-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    Bagian 2 · Waktu &amp; Tempat Pelaksanaan
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Tambahkan tanggal, jam pelaksanaan, dan lokasi atau tautan kegiatan.
                  </p>
                </div>
                <Tahap4Waktu
                  jadwal={state4}
                  bisaEdit={awal.bisaEdit}
                  galat={galat4}
                  onUbah={(baru) => {
                    setState4(baru);
                    if (tahap4Skema.safeParse({ jadwal_pelaksanaan: baru }).success) {
                      jadwalkanAutosave(() =>
                        aksiSimpanTahap4(awal.kegiatan.id, {
                          jadwal_pelaksanaan: baru,
                        }),
                      );
                    }
                  }}
                />
              </div>
            </div>
          ) : tahapAktif === 3 ? (
            <div className="space-y-8">
              <div className="space-y-3">
                <div className="border-b border-border pb-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    Bagian 1 · Susunan Kepanitiaan
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Atur panitia inti dan koordinator/anggota tiap sie pelaksana.
                  </p>
                </div>
                <Tahap5Panitia
                  kegiatanId={awal.kegiatan.id}
                  panitia={state5}
                  daftarAnggota={awal.daftarAnggota}
                  bisaEdit={awal.bisaEdit}
                  bolehEditSteering={bolehEditSteering}
                  onUbah={(baru) => {
                    setState5(baru);
                    jadwalkanAutosave(() =>
                      aksiSimpanTahap5(awal.kegiatan.id, { panitia: baru }),
                    );
                  }}
                />
              </div>

              <div className="space-y-3 border-t border-border pt-6">
                <div className="border-b border-border pb-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    Bagian 2 · Rencana Anggaran Biaya (RAB)
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Catat pemasukan dan pengeluaran per sie, lalu unduh Excel jika diperlukan.
                  </p>
                </div>
                <Tahap6Rab
                  kegiatanId={awal.kegiatan.id}
                  items={state6}
                  targetPeserta={state3.target_peserta}
                  kerjaSama={state1.kerja_sama}
                  mitraNama={mitraTerpilih?.nama ?? null}
                  bisaEdit={awal.bisaEdit}
                  onSebelumUnduh={() =>
                    simpanSekarang(() =>
                      aksiSimpanTahap6(awal.kegiatan.id, { rabitem: state6 }),
                    )
                  }
                  onUbah={(baru) => {
                    setState6(baru);
                    if (tahap6Skema.safeParse({ rabitem: baru }).success) {
                      jadwalkanAutosave(() =>
                        aksiSimpanTahap6(awal.kegiatan.id, { rabitem: baru }),
                      );
                    }
                  }}
                />
              </div>
            </div>
          ) : tahapAktif === 4 ? (
            <div className="space-y-8">
              <div className="space-y-3">
                <div className="border-b border-border pb-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    Bagian 1 · Susunan Acara &amp; Persiapan
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Isi jadwal pra-acara dan rundown hari H; linimasa tersusun otomatis.
                  </p>
                </div>
                <Tahap7Acara
                  kegiatanId={awal.kegiatan.id}
                  persiapan={state7.persiapan}
                  rundown={state7.rundown}
                  jadwalPelaksanaan={state4}
                  panitia={state5}
                  bisaEdit={awal.bisaEdit}
                  onUbah={(baru) => {
                    setState7(baru);
                    if (tahap7Skema.safeParse(baru).success) {
                      jadwalkanAutosave(() =>
                        aksiSimpanTahap7(awal.kegiatan.id, baru),
                      );
                    }
                  }}
                />
              </div>

              <div className="space-y-3 border-t border-border pt-6">
                <div className="border-b border-border pb-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    Bagian 2 · Lampiran Dokumen &amp; Desain
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Unggah CV pemateri, flyer, banner, dan sertifikat (JPG, PNG, atau PDF).
                  </p>
                </div>
                <Tahap8Lampiran
                  kegiatanId={awal.kegiatan.id}
                  lampiran={state8}
                  linimasa={linimasa}
                  bisaEdit={awal.bisaEdit}
                  onUbah={setState8}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-8">
              <div className="print:hidden space-y-3 rounded-xl border border-border bg-muted/20 p-4">
                <div className="border-b border-border pb-2">
                  <h3 className="text-sm font-semibold text-foreground">
                    Bagian 1 · Kelengkapan &amp; Pengajuan Proposal ke BPH
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Pastikan seluruh bagian inti sudah lengkap sebelum mengirim ke BPH.
                  </p>
                </div>
                <Tahap10Submit
                  kegiatan={kegiatanTerkini}
                  dokumen={dokumenTerkini}
                  penandatangan={state2.penandatangan}
                  panitia={state5}
                  jadwal={jadwalGabungan}
                  rabitem={state6}
                  lampiran={state8}
                  bisaEdit={awal.bisaEdit}
                  onLompatTahap={(t) => void pindahKeTahap(t)}
                />
              </div>

              <div className="space-y-3">
                <div className="border-b border-border pb-2 print:hidden">
                  <h3 className="text-sm font-semibold text-foreground">
                    Bagian 2 · Pratinjau Dokumen Resmi &amp; Cetak PDF
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Periksa tampilan halaman demi halaman sebelum dicetak atau disimpan PDF.
                  </p>
                </div>
                <Tahap9Review
                  kegiatan={kegiatanTerkini}
                  departemenNama={awal.departemenNama}
                  mitraNama={mitraTerpilih?.nama ?? null}
                  dokumen={dokumenTerkini}
                  penandatangan={state2.penandatangan}
                  panitia={state5}
                  jadwal={jadwalGabungan}
                  rabitem={state6}
                  lampiran={state8}
                  bisaEdit={awal.bisaEdit}
                  onEditTahap={(t) => void pindahKeTahap(t)}
                />
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {pesanGalat ? (
        <p role="alert" className="text-xs font-medium text-destructive print:hidden">
          {pesanGalat}
        </p>
      ) : null}

      {/* Bilah Aksi Menempel di Bawah pada HP (PRD 12) & Rapi di Desktop */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 px-4 py-3 backdrop-blur-xs print:hidden sm:static sm:rounded-xl sm:border sm:bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={tahapAktif <= 1}
            onClick={() => void pindahKeTahap(tahapAktif - 1)}
            className="min-h-11 gap-1.5 px-4"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Sebelumnya
          </Button>

          <span className="text-center text-xs text-muted-foreground sm:hidden">
            {statusSimpan === "menyimpan"
              ? "Menyimpan…"
              : statusSimpan === "tersimpan"
                ? "Tersimpan"
                : statusSimpan === "gagal"
                  ? "Gagal simpan"
                  : `Tahap ${tahapAktif}/5`}
          </span>

          <Button
            type="button"
            disabled={tahapAktif >= 5}
            onClick={() => void pindahKeTahap(tahapAktif + 1)}
            className="min-h-11 gap-1.5 px-4"
          >
            Selanjutnya
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
