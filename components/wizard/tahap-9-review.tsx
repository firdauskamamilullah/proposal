"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Pencil,
  Printer,
} from "lucide-react";
import Image from "next/image";
import type { ReactNode } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { PratinjauPdfCetak } from "@/components/wizard/pratinjau-pdf-cetak";
import { urutkanPanitiaBaku } from "@/lib/data/wizard-helpers";
import {
  periksaKelengkapanProposal,
  susunLinimasaOtomatis,
  susunMatriksLinimasa,
} from "@/lib/data/wizard-m5-helpers";
import {
  formatRupiah,
  formatTanggalIndonesia,
  formatTanggalPendek,
  hitungTotalItemRab,
} from "@/lib/format/indonesia";
import type {
  Dokumen,
  Jadwal,
  Kegiatan,
  Lampiran,
  Panitia,
  Penandatangan,
  RabItem,
} from "@/lib/types/database";
import { hitungRingkasanRab } from "@/lib/validators/skema";

interface Tahap9Props {
  kegiatan: Kegiatan;
  departemenNama: string;
  mitraNama: string | null;
  dokumen: Dokumen;
  penandatangan: Penandatangan[];
  panitia: Panitia[];
  jadwal: Jadwal[];
  rabitem: RabItem[];
  lampiran: Lampiran[];
  bisaEdit: boolean;
  onEditTahap: (tahap: number) => void;
}

function TombolEdit({
  tahap,
  bisaEdit,
  onEditTahap,
}: {
  tahap: number;
  bisaEdit: boolean;
  onEditTahap: (t: number) => void;
}) {
  if (!bisaEdit) return null;
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={() => onEditTahap(tahap)}
      className="print:hidden min-h-11 gap-1.5 text-xs font-sans"
    >
      <Pencil className="size-3.5" aria-hidden="true" />
      Kembali edit
    </Button>
  );
}

export function Tahap9Review({
  kegiatan,
  departemenNama,
  mitraNama,
  dokumen,
  penandatangan,
  panitia,
  jadwal,
  rabitem,
  lampiran,
  bisaEdit,
  onEditTahap,
}: Tahap9Props) {
  const teksDepartemen = departemenNama.trim();
  const labelDepartemenPengaju = teksDepartemen
    ? /^departemen\b/i.test(teksDepartemen)
      ? teksDepartemen
      : `Departemen ${teksDepartemen}`
    : null;
  const tanggalAcuanHeader = new Date(dokumen.diperbarui_pada);
  const bulanPengajuan = new Intl.DateTimeFormat("id-ID", {
    month: "long",
    timeZone: "Asia/Jakarta",
  }).format(tanggalAcuanHeader);
  const tahunPengajuan = new Intl.DateTimeFormat("id-ID", {
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(tanggalAcuanHeader);
  const headerNaskah = {
    namaKegiatan: kegiatan.nama,
    organisasi: "HIMTEKBI",
    bulanTahun: `${bulanPengajuan} - ${tahunPengajuan}`,
  };

  const periksa = periksaKelengkapanProposal({
    kegiatan,
    dokumen,
    penandatangan,
    panitia,
    jadwal,
    rabitem,
    lampiran,
  });

  const panitiaTerurut = urutkanPanitiaBaku(panitia);
  const panitiaIntiDanPimpinan = panitiaTerurut.filter(
    (p) => p.kelompok !== "sie",
  );
  const panitiaSie = panitiaTerurut.filter((p) => p.kelompok === "sie");

  const sieUnik = Array.from(
    new Set(panitiaSie.map((p) => p.sie || "Sie Lainnya")),
  );

  const pelaksanaan = jadwal.filter((j) => j.jenis === "pelaksanaan");
  const persiapan = jadwal.filter((j) => j.jenis === "persiapan");
  const rundown = jadwal.filter((j) => j.jenis === "rundown");
  const linimasa = susunLinimasaOtomatis(jadwal);
  const matriks = susunMatriksLinimasa(linimasa);

  const ringkasanRab = hitungRingkasanRab(rabitem);
  const pemasukan = rabitem.filter((r) => r.tipe === "pemasukan");
  const pengeluaran = [...rabitem.filter((r) => r.tipe === "pengeluaran")].sort(
    (a, b) => a.sumber_atau_sie.localeCompare(b.sumber_atau_sie, "id"),
  );
  const siePengeluaranUnik = Array.from(
    new Set(pengeluaran.map((p) => p.sumber_atau_sie)),
  );

  const namaPj = (r: Jadwal) => {
    if (r.pj_panitia_id) {
      return panitia.find((p) => p.id === r.pj_panitia_id)?.nama ?? "-";
    }
    return r.pj_manual || "-";
  };

  // Susun pasangan Lembar Pengesahan seperti template Proposal_TechToSchool
  const cariTtd = (kata: string) =>
    penandatangan.find((p) => p.jabatan.toLowerCase().includes(kata));
  const ttdHima = cariTtd("himtekbi");
  const ttdKetua = cariTtd("ketua pelaksana") ?? cariTtd("ketua panitia");
  const ttdDpm = cariTtd("dpm");
  const ttdBem = cariTtd("bem");
  const ttdMenyetujui = penandatangan.filter(
    (p) =>
      p.id !== ttdHima?.id &&
      p.id !== ttdKetua?.id &&
      p.id !== ttdDpm?.id &&
      p.id !== ttdBem?.id,
  );

  return (
    <div className="space-y-6 print:space-y-0">
      {/* Daftar Periksa & Tombol Unduh/Cetak (disembunyikan saat print) */}
      <div className="print:hidden space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 p-4">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Daftar Periksa Kelengkapan Proposal
            </h3>
            <p className="text-xs text-muted-foreground">
              Tata naskah mengikuti contoh resmi Proposal Tech to School &amp; RAB
              HIMTEKBI (Arial, ukuran A4, margin kiri 3 cm · atas/kanan/bawah 2 cm).
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href={`/api/proker/${kegiatan.id}/rab-xlsx`}
              className={buttonVariants({
                variant: "outline",
                size: "sm",
                className: "min-h-11 gap-1.5 text-xs",
              })}
            >
              <Download className="size-4" aria-hidden="true" />
              Unduh RAB (.xlsx)
            </a>
            <Button
              type="button"
              size="sm"
              onClick={() => window.print()}
              className="min-h-11 gap-1.5 text-xs"
            >
              <Printer className="size-4" aria-hidden="true" />
              Cetak / Simpan PDF
            </Button>
          </div>
        </div>

        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {periksa.daftar.map((item) => (
            <li
              key={item.kode}
              className="flex items-start justify-between gap-2 rounded-lg border border-border bg-card p-3 text-xs"
            >
              <div className="flex items-start gap-2">
                {item.lengkap ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                ) : (
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
                )}
                <div>
                  <p className="font-semibold text-foreground">{item.label}</p>
                  <p className="text-muted-foreground">{item.pesan}</p>
                </div>
              </div>
              <TombolEdit
                tahap={item.tahap}
                bisaEdit={bisaEdit}
                onEditTahap={onEditTahap}
              />
            </li>
          ))}
        </ul>
      </div>

      {/* Pratinjau Dokumen Tata Naskah Proposal (Kertas A4 · Margin Kiri 3cm, Atas/Kanan/Bawah 2cm) */}
      <div className="rounded-xl border border-border bg-muted/35 p-3 sm:p-6 print:mt-0 print:border-0 print:bg-transparent print:p-0">
        <article
          className="mx-auto w-full max-w-[21cm] space-y-6 text-[12pt] leading-[1.5] text-naskah-tinta print:w-full print:max-w-none print:space-y-0"
          style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
        >
          {/* Halaman 1: Sampul Resmi Proposal (full-bleed A4, 296mm agar tidak terpotong di batas halaman cetak) */}
          <div className="space-y-2 print:space-y-0 print:break-after-page">
            <p className="px-1 font-sans text-xs font-medium text-muted-foreground print:hidden">
              Halaman 1 · Sampul Proposal
            </p>
            <header className="relative flex min-h-[26cm] flex-col justify-between overflow-hidden rounded-lg border border-border bg-naskah-kertas shadow-sm print:h-[296mm] print:min-h-0 print:w-full print:rounded-none print:border-0 print:shadow-none">
            {/* Blok Dekorasi Kanan Atas + Logo UAM & HIMTEKBI */}
            <div className="relative flex items-start justify-between pr-6 pl-[1.5cm] pt-[1.5cm] sm:pl-[3cm] sm:pr-0 sm:pt-[2cm] print:pt-[2cm] print:pr-0 print:pl-[3cm]">
              {/* Tanda siku halus + Logo UAM & HIMTEKBI sejajar kotak hijau */}
              <div className="relative pt-12 sm:pt-16 print:pt-16">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-0 left-0 size-5 border-t border-l border-naskah-siku-sampul"
                />
                <div className="flex items-center gap-5 sm:gap-6 print:gap-6">
                  <Image
                    src="/images/logo-uam.png"
                    alt="Logo Universitas Anwar Medika"
                    width={112}
                    height={112}
                    className="size-24 object-contain sm:size-28 print:size-28"
                  />
                  <Image
                    src="/images/logo-himtekbi.png"
                    alt="Logo HIMTEKBI"
                    width={112}
                    height={112}
                    className="size-24 object-contain sm:size-28 print:size-28"
                  />
                </div>
              </div>

              {/* Kotak Gradien Oranye-Emas Pojok Kanan Atas + Kotak Hijau */}
              <div
                aria-hidden="true"
                className="pointer-events-none -mt-[1.5cm] -mr-6 flex flex-col items-end sm:-mt-[2cm] sm:mr-0 print:-mt-[2cm] print:mr-0"
              >
                <div
                  className="flex h-40 w-36 items-center justify-center sm:h-44 sm:w-44 print:h-44 print:w-44"
                  style={{
                    background:
                      "linear-gradient(180deg, var(--naskah-oranye-sampul) 0%, var(--naskah-amber) 100%)",
                  }}
                >
                  <span className="text-[18pt] font-black tracking-tight text-naskah-tinta">
                    {(kegiatan.periode || "2026").match(/\d{4}/)?.[0] ??
                      (kegiatan.periode || "2026")}
                  </span>
                </div>
                <div className="-mt-7 mr-28 flex items-end gap-2 sm:mr-36 print:mr-36">
                  <div
                    className="size-20 sm:size-24 print:size-24"
                    style={{
                      background:
                        "linear-gradient(180deg, var(--naskah-hijau-sampul) 0%, var(--naskah-hijau-sampul-muda) 75%, var(--naskah-kertas) 100%)",
                    }}
                  />
                  <div className="mb-1 flex items-end gap-2">
                    <span className="mb-2 block size-5 bg-naskah-oranye-sampul" />
                    <span className="block h-5 w-4 bg-naskah-hijau-sampul" />
                  </div>
                </div>
              </div>
            </div>

            {/* Judul & Tema Kegiatan (Rata Kiri agak ke atas, margin kiri 3cm) */}
            <div className="mt-12 mb-auto py-4 pr-[1.5cm] pl-[1.5cm] text-left sm:mt-16 sm:pr-[2cm] sm:pl-[3cm] print:mt-16 print:pr-[2cm] print:pl-[3cm]">
              <h2
                className="text-[24pt] font-black not-italic leading-tight tracking-tight text-naskah-tinta"
                style={{ fontFamily: '"Arial Black", Arial, sans-serif' }}
              >
                {kegiatan.nama}
              </h2>
              <p
                className="mt-6 max-w-xl text-[16pt] leading-relaxed text-naskah-tinta"
                style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
              >
                &ldquo;{kegiatan.tema || "-"}&rdquo;
              </p>
            </div>

            {/* Keterangan Pengaju & Footer 2 Warna (Hijau & Kuning Emas) */}
            <div className="shrink-0 space-y-6">
              <div className="pr-[1.5cm] pl-[1.5cm] text-left text-[12pt] leading-relaxed text-naskah-tinta sm:pr-[2cm] sm:pl-[3cm] print:pr-[2cm] print:pl-[3cm]">
                <p>Diajukan Oleh:</p>
                {labelDepartemenPengaju ? <p>{labelDepartemenPengaju}</p> : null}
                <p>Himpunan Mahasiswa Teknologi dan Bisnis</p>
                {kegiatan.kerja_sama && mitraNama ? (
                  <p className="text-[11pt]">Bekerja sama dengan: {mitraNama}</p>
                ) : null}
              </div>

              <div className="grid grid-cols-[2fr_3fr]">
                <div className="flex items-center justify-center bg-naskah-hijau-sampul px-4 py-4 text-center">
                  <span className="text-[13pt] font-bold tracking-tight text-naskah-putih sm:text-[15pt] print:text-[15pt]">
                    www.uam.ac.id
                  </span>
                </div>
                <div className="flex flex-col items-center justify-center bg-naskah-amber px-4 py-3 text-center text-[9.5pt] leading-[1.3] text-naskah-tinta">
                  <p className="text-[10pt] font-bold">UNIVERSITAS ANWAR MEDIKA</p>
                  <p>Jalan Raya By Pass Krian KM. 33</p>
                  <p>Balongbendo, Sidoarjo, 61263</p>
                  <p>Telp. (031) 99892096 - 082233362014</p>
                </div>
              </div>
            </div>
            </header>
          </div>

          {/* Halaman 2: Lembar Pengesahan Proposal */}
          <LembarPratinjauA4
            labelHalaman="Halaman 2 · Lembar Pengesahan"
            headerNaskah={headerNaskah}
            pecahHalamanSetelah
          >
            <section className="space-y-4">
              {bisaEdit ? (
                <div className="flex justify-end print:hidden">
                  <TombolEdit
                    tahap={1}
                    bisaEdit={bisaEdit}
                    onEditTahap={onEditTahap}
                  />
                </div>
              ) : null}
              <div className="text-center">
                <h3 className="text-[14pt] font-bold uppercase">
                  LEMBAR PENGESAHAN PROPOSAL
                </h3>
                <p className="text-[14pt] font-bold italic uppercase">
                  {kegiatan.nama}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-x-6 pt-4 text-center text-[11.5pt]">
                <div />
                <p>
                  Sidoarjo,{" "}
                  {formatTanggalIndonesia(
                    new Date(dokumen.diperbarui_pada),
                  ).replace(/^[^,]+,\s*/, "")}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-x-6 gap-y-7 text-center text-[11.5pt]">
                {ttdHima ? (
                  <BlokTtdPengesahan
                    jabatan={ttdHima.jabatan}
                    nama={ttdHima.nama}
                    identitas={ttdHima.identitas}
                  />
                ) : null}

                {ttdKetua ? (
                  <BlokTtdPengesahan
                    jabatan="Ketua Panitia"
                    nama={ttdKetua.nama}
                    identitas={ttdKetua.identitas}
                  />
                ) : null}

                {ttdDpm ? (
                  <BlokTtdPengesahan
                    pengantar="Mengetahui,"
                    jabatan={ttdDpm.jabatan}
                    nama={ttdDpm.nama}
                    identitas={ttdDpm.identitas}
                  />
                ) : null}

                {ttdBem ? (
                  <BlokTtdPengesahan
                    pengantar="Penanggungjawab Kegiatan,"
                    jabatan={ttdBem.jabatan}
                    nama={ttdBem.nama}
                    identitas={ttdBem.identitas}
                  />
                ) : null}
              </div>

              {ttdMenyetujui.length > 0 ? (
                <div className="space-y-2 pt-4 text-center text-[11.5pt]">
                  <p>Menyetujui,</p>
                  <div className="grid grid-cols-2 gap-x-6 gap-y-7">
                    {ttdMenyetujui.map((p) => (
                      <BlokTtdPengesahan
                        key={p.id}
                        jabatan={p.jabatan}
                        nama={p.nama}
                        identitas={p.identitas}
                      />
                    ))}
                  </div>
                </div>
              ) : null}
            </section>
          </LembarPratinjauA4>

          {/* Halaman 3: Judul, Tema, A. Latar Belakang s/d D. Waktu Pelaksanaan */}
          <LembarPratinjauA4
            labelHalaman="Halaman 3 · Narasi & Waktu Pelaksanaan (A–D)"
            headerNaskah={headerNaskah}
            pecahHalamanSetelah
          >
            {/* Judul & Tema Isi */}
            <section className="space-y-1 text-center">
              {bisaEdit ? (
                <div className="flex justify-end print:hidden">
                  <TombolEdit
                    tahap={1}
                    bisaEdit={bisaEdit}
                    onEditTahap={onEditTahap}
                  />
                </div>
              ) : null}
              <h3
                className="text-center text-[12pt] font-bold not-italic"
                style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
              >
                {kegiatan.nama}
              </h3>
              <p
                className="text-center text-[12pt]"
                style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
              >
                &ldquo;{kegiatan.tema || "-"}&rdquo;
              </p>
            </section>

            {/* A. Latar Belakang, B. Tujuan, C. Sasaran */}
            <section className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[12pt] font-bold">
                    A. Latar Belakang Kegiatan
                  </h3>
                  <TombolEdit
                    tahap={2}
                    bisaEdit={bisaEdit}
                    onEditTahap={onEditTahap}
                  />
                </div>
                <p className="whitespace-pre-line pl-5 text-justify text-[12pt]">
                  {dokumen.isi.latar_belakang || "-"}
                </p>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-[12pt] font-bold">B. Tujuan Kegiatan</h3>
                <div className="space-y-1 pl-5 text-[12pt]">
                  <p>Kegiatan {kegiatan.nama} bertujuan untuk :</p>
                  <ol className="list-decimal space-y-1 pl-5 text-justify">
                    {(dokumen.isi.tujuan ?? []).map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ol>
                </div>
              </div>

              <div className="space-y-1.5">
                <h3 className="text-[12pt] font-bold">C. Sasaran Kegiatan</h3>
                <p className="pl-5 text-justify text-[12pt]">
                  {dokumen.isi.sasaran || "-"} (Target peserta:{" "}
                  {kegiatan.target_peserta} peserta).
                </p>
              </div>
            </section>

            {/* D. Waktu Pelaksanaan */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[12pt] font-bold">D. Waktu Pelaksanaan</h3>
                <TombolEdit
                  tahap={2}
                  bisaEdit={bisaEdit}
                  onEditTahap={onEditTahap}
                />
              </div>
              <div className="space-y-3 pl-5 text-[12pt]">
                {pelaksanaan.map((j, idx) => (
                  <div key={j.id} className="break-inside-avoid space-y-0.5">
                    {pelaksanaan.length > 1 ? (
                      <p className="font-bold">Pelaksanaan Gelombang {idx + 1}</p>
                    ) : null}
                    <div className="grid grid-cols-[120px_12px_1fr] gap-y-0.5">
                      <span>Hari/Tanggal</span>
                      <span>:</span>
                      <span>
                        {formatTanggalIndonesia(new Date(`${j.tanggal}T12:00:00+07:00`))}
                      </span>
                      <span>Waktu</span>
                      <span>:</span>
                      <span>
                        {j.jam_mulai ?? "-"} WIB – {j.jam_selesai ?? "-"} WIB
                      </span>
                      <span>Tempat</span>
                      <span>:</span>
                      <span>{j.tempat || "-"}</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </LembarPratinjauA4>

          {/* Halaman 4: E. Susunan Panitia & F. Rencana Anggaran Dana */}
          <LembarPratinjauA4
            labelHalaman="Halaman 4 · Susunan Panitia & Rencana Anggaran Dana (E–F)"
            headerNaskah={headerNaskah}
            pecahHalamanSetelah
          >
            {/* E. Susunan Panitia */}
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[12pt] font-bold">E. Susunan Panitia</h3>
                <TombolEdit
                  tahap={3}
                  bisaEdit={bisaEdit}
                  onEditTahap={onEditTahap}
                />
              </div>

              <div className="space-y-1 pl-5 text-[11.5pt]">
                {panitiaIntiDanPimpinan.map((p) => (
                  <div key={p.id} className="grid grid-cols-[165px_12px_1fr] gap-y-0.5">
                    <span>{p.jabatan}</span>
                    <span>:</span>
                    <span className="break-words">
                      {p.nama}
                      {p.identitas ? ` (${p.identitas})` : ""}
                      {p.prodi && p.prodi !== "-" ? ` – ${p.prodi}` : ""}
                    </span>
                  </div>
                ))}
              </div>

              {panitiaSie.length > 0 ? (
                <div className="overflow-x-auto pl-5 print:overflow-visible">
                  <table className="w-full border-collapse border border-naskah-garis text-left text-[10pt] leading-snug">
                    <thead>
                      <tr>
                        <th className="border border-naskah-garis px-2 py-1.5 font-bold">Nama</th>
                        <th className="border border-naskah-garis px-2 py-1.5 font-bold">NIM</th>
                        <th className="border border-naskah-garis px-2 py-1.5 font-bold">Prodi</th>
                        <th className="border border-naskah-garis px-2 py-1.5 font-bold">Jabatan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {sieUnik.map((namaSie) => {
                        const anggotaSie = panitiaSie.filter(
                          (p) => (p.sie || "Sie Lainnya") === namaSie,
                        );
                        return (
                          <FragmentSiePanitia
                            key={namaSie}
                            namaSie={namaSie}
                            anggotaSie={anggotaSie}
                          />
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </section>

            {/* F. Rencana Anggaran Dana */}
            <section className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[12pt] font-bold">F. Rencana Anggaran Dana</h3>
                <TombolEdit
                  tahap={3}
                  bisaEdit={bisaEdit}
                  onEditTahap={onEditTahap}
                />
              </div>

              <div className="space-y-4 pl-5">
                <div className="overflow-x-auto print:overflow-visible">
                  <table className="w-full border-collapse border border-naskah-garis text-center text-[10pt] leading-snug">
                    <thead>
                      <tr className="bg-naskah-amber font-bold">
                        <th colSpan={5} className="border border-naskah-garis px-2 py-1.5">
                          Pemasukan
                        </th>
                      </tr>
                      <tr className="bg-naskah-peach font-normal">
                        <th className="border border-naskah-garis px-2 py-1.5">Keterangan</th>
                        <th className="border border-naskah-garis px-2 py-1.5">Qyt</th>
                        <th className="border border-naskah-garis px-2 py-1.5">Satuan</th>
                        <th className="border border-naskah-garis px-2 py-1.5">Biaya</th>
                        <th className="border border-naskah-garis px-2 py-1.5">Jumlah</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pemasukan.map((item) => (
                        <tr key={item.id} className="break-inside-avoid">
                          <td className="border border-naskah-garis px-2 py-1 text-left">
                            {item.sumber_atau_sie}
                            {item.keterangan ? ` - ${item.keterangan}` : ""}
                          </td>
                          <td className="border border-naskah-garis px-2 py-1">
                            {item.jumlah}
                          </td>
                          <td className="border border-naskah-garis px-2 py-1">
                            {item.satuan}
                          </td>
                          <td className="whitespace-nowrap border border-naskah-garis px-2 py-1 text-right">
                            {formatRupiah(item.harga)}
                          </td>
                          <td className="whitespace-nowrap border border-naskah-garis px-2 py-1 text-right">
                            {formatRupiah(hitungTotalItemRab(item.jumlah, item.harga))}
                          </td>
                        </tr>
                      ))}
                      <tr className="font-bold">
                        <td colSpan={4} className="border border-naskah-garis px-2 py-1.5">
                          Total
                        </td>
                        <td className="whitespace-nowrap border border-naskah-garis px-2 py-1.5 text-right">
                          {formatRupiah(ringkasanRab.totalPemasukan)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="overflow-x-auto print:overflow-visible">
                  <table className="w-full border-collapse border border-naskah-garis text-center text-[9pt] leading-snug">
                    <thead>
                      <tr className="bg-naskah-amber font-bold">
                        <th colSpan={8} className="border border-naskah-garis px-1.5 py-1.5 text-[10pt]">
                          Pengeluaran
                        </th>
                      </tr>
                      <tr className="font-normal">
                        <th className="border border-naskah-garis px-1 py-1">No.</th>
                        <th className="border border-naskah-garis px-1 py-1">Tanggal</th>
                        <th className="border border-naskah-garis px-1 py-1">Kegiatan</th>
                        <th className="border border-naskah-garis px-1 py-1">Keterangan</th>
                        <th className="border border-naskah-garis px-1 py-1">Jml</th>
                        <th className="border border-naskah-garis px-1 py-1">Satuan</th>
                        <th className="border border-naskah-garis px-1 py-1">Biaya</th>
                        <th className="border border-naskah-garis px-1 py-1">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {siePengeluaranUnik.map((namaSie) => (
                        <FragmentSieRab
                          key={namaSie}
                          namaSie={namaSie}
                          items={pengeluaran.filter((p) => p.sumber_atau_sie === namaSie)}
                          mulaiNomor={
                            pengeluaran.findIndex(
                              (p) => p.sumber_atau_sie === namaSie,
                            ) + 1
                          }
                        />
                      ))}
                      <tr className="font-bold">
                        <td colSpan={7} className="border border-naskah-garis px-1.5 py-1.5">
                          Sub Total
                        </td>
                        <td className="whitespace-nowrap border border-naskah-garis px-1.5 py-1.5 text-right">
                          {formatRupiah(ringkasanRab.totalPengeluaran)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="overflow-x-auto print:overflow-visible">
                  <table className="w-full border-collapse border border-naskah-garis text-center text-[10pt] leading-snug">
                    <thead>
                      <tr className="bg-naskah-amber font-bold">
                        <th colSpan={3} className="border border-naskah-garis px-2 py-1.5">
                          Rancangan
                        </th>
                      </tr>
                      <tr className="bg-naskah-peach font-normal">
                        <th className="w-14 border border-naskah-garis px-2 py-1.5">No</th>
                        <th className="border border-naskah-garis px-2 py-1.5">Keterangan</th>
                        <th className="w-[28%] border border-naskah-garis px-2 py-1.5">Nominal</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td className="border border-naskah-garis px-2 py-1">1</td>
                        <td className="border border-naskah-garis px-2 py-1">Pemasukan</td>
                        <td className="whitespace-nowrap border border-naskah-garis px-2 py-1 text-right">
                          {formatRupiah(ringkasanRab.totalPemasukan)}
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-naskah-garis px-2 py-1">2</td>
                        <td className="border border-naskah-garis px-2 py-1">Pengeluaran</td>
                        <td className="whitespace-nowrap border border-naskah-garis px-2 py-1 text-right">
                          {formatRupiah(ringkasanRab.totalPengeluaran)}
                        </td>
                      </tr>
                      <tr>
                        <td className="border border-naskah-garis px-2 py-1">3</td>
                        <td className="border border-naskah-garis px-2 py-1">
                          {kegiatan.kerja_sama && mitraNama
                            ? `Sisa Masuk Kas HIMTEKBI & ${mitraNama}`
                            : "Sisa Masuk Kas HIMTEKBI"}
                        </td>
                        <td className="whitespace-nowrap border border-naskah-garis px-2 py-1 text-right">
                          {formatRupiah(ringkasanRab.sisaDana)}
                        </td>
                      </tr>
                      <tr className="font-bold">
                        <td colSpan={2} className="border border-naskah-garis px-2 py-1">
                          Sisa
                        </td>
                        <td className="whitespace-nowrap border border-naskah-garis px-2 py-1 text-right">
                          {formatRupiah(0)}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </LembarPratinjauA4>

          {/* Halaman 5: G. Susunan Acara & H. Penutup */}
          <LembarPratinjauA4
            labelHalaman="Halaman 5 · Susunan Acara & Penutup (G–H)"
            headerNaskah={headerNaskah}
            pecahHalamanSetelah
          >
            {/* G. Susunan Acara */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[12pt] font-bold">G. Susunan Acara</h3>
                <TombolEdit
                  tahap={4}
                  bisaEdit={bisaEdit}
                  onEditTahap={onEditTahap}
                />
              </div>

              <div className="overflow-x-auto pl-5 print:overflow-visible">
                <table className="w-full border-collapse border border-naskah-garis text-left text-[9.5pt] leading-snug">
                  <thead>
                    <tr className="bg-naskah-kuning font-bold">
                      <th className="w-[22%] border border-naskah-garis px-1.5 py-1.5">HARI/TANGGAL</th>
                      <th className="w-[17%] border border-naskah-garis px-1.5 py-1.5">WAKTU (WIB)</th>
                      <th className="w-[43%] border border-naskah-garis px-1.5 py-1.5">KEGIATAN</th>
                      <th className="w-[18%] border border-naskah-garis px-1.5 py-1.5">PJ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {persiapan.length > 0 ? (
                      <>
                        <tr className="font-bold">
                          <td colSpan={4} className="border border-naskah-garis px-1.5 py-1">
                            RUNDOWN PRA ACARA
                          </td>
                        </tr>
                        {persiapan.map((p) => (
                          <tr key={p.id} className="break-inside-avoid">
                            <td className="border border-naskah-garis px-1.5 py-1">
                              {formatTanggalIndonesia(
                                new Date(`${p.tanggal}T12:00:00+07:00`),
                              )}
                            </td>
                            <td className="border border-naskah-garis px-1.5 py-1">-</td>
                            <td className="border border-naskah-garis px-1.5 py-1">
                              {p.acara}
                              {p.keterangan ? ` (${p.keterangan})` : ""}
                            </td>
                            <td className="border border-naskah-garis px-1.5 py-1">-</td>
                          </tr>
                        ))}
                      </>
                    ) : null}

                    <tr className="bg-naskah-amber font-bold">
                      <td colSpan={4} className="border border-naskah-garis px-1.5 py-1 uppercase">
                        RUNDOWN ACARA {kegiatan.nama}
                      </td>
                    </tr>
                    {rundown.map((r) => (
                      <tr key={r.id} className="break-inside-avoid">
                        <td className="border border-naskah-garis px-1.5 py-1">
                          {formatTanggalIndonesia(
                            new Date(`${r.tanggal}T12:00:00+07:00`),
                          )}
                        </td>
                        <td className="whitespace-nowrap border border-naskah-garis px-1.5 py-1">
                          {r.jam_mulai ?? "-"} – {r.jam_selesai ?? "-"}
                        </td>
                        <td className="border border-naskah-garis px-1.5 py-1">{r.acara}</td>
                        <td className="border border-naskah-garis px-1.5 py-1">{namaPj(r)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* H. Penutup */}
            <section className="space-y-2 text-[12pt]">
              <h3 className="text-[12pt] font-bold">H. Penutup</h3>
              <p className="pl-5 text-justify">
                Demikian proposal ini kami buat, kami mengharapkan adanya dukungan dari
                pimpinan Universitas Anwar Medika agar kegiatan{" "}
                <strong>{kegiatan.nama}</strong> ini dapat berjalan dengan baik dan sesuai
                dengan yang diharapkan.
              </p>
            </section>
          </LembarPratinjauA4>

          {/* Halaman 6: LAMPIRAN */}
          <LembarPratinjauA4
            labelHalaman="Halaman 6 · Lampiran"
            headerNaskah={headerNaskah}
          >
            <section className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[12pt] font-bold uppercase">LAMPIRAN</h3>
                <TombolEdit
                  tahap={4}
                  bisaEdit={bisaEdit}
                  onEditTahap={onEditTahap}
                />
              </div>

              {/* Lampiran 1: Matriks Linimasa Bulan x Minggu 1-4 */}
              <div className="space-y-2 text-[10pt]">
                <p className="font-bold">Lampiran 1 Linimasa Kegiatan</p>
                {matriks.baris.length === 0 ? (
                  <p className="text-muted-foreground">Belum ada jadwal kegiatan.</p>
                ) : (
                  <div className="overflow-x-auto print:overflow-visible">
                    <table className="w-full border-collapse border border-naskah-garis text-center text-[9pt] leading-snug text-naskah-tinta">
                      <thead>
                        <tr>
                          <th rowSpan={3} className="border border-naskah-garis px-1.5 py-1">
                            No
                          </th>
                          <th
                            rowSpan={3}
                            className="border border-naskah-garis px-1.5 py-1 text-left"
                          >
                            Nama Kegiatan
                          </th>
                          {matriks.daftarBulan.map((b) => (
                            <th
                              key={b.kunci}
                              colSpan={4}
                              className="border border-naskah-garis px-1 py-1"
                            >
                              {b.labelBulan}
                            </th>
                          ))}
                        </tr>
                        <tr className="text-[8.5pt]">
                          {matriks.daftarBulan.map((b) => (
                            <th
                              key={`${b.kunci}-minggu`}
                              colSpan={4}
                              className="border border-naskah-garis px-1 py-0.5 font-normal"
                            >
                              Minggu
                            </th>
                          ))}
                        </tr>
                        <tr className="text-[8.5pt]">
                          {matriks.daftarBulan.map((b) =>
                            ([1, 2, 3, 4] as const).map((m) => (
                              <th
                                key={`${b.kunci}-${m}`}
                                className="border border-naskah-garis px-1 py-0.5"
                              >
                                {m}
                              </th>
                            )),
                          )}
                        </tr>
                      </thead>
                      <tbody>
                        {matriks.baris.map((row) => (
                          <tr key={`${row.no}-${row.judul}`} className="break-inside-avoid">
                            <td className="border border-naskah-garis px-1 py-1">{row.no}.</td>
                            <td className="border border-naskah-garis px-1.5 py-1 text-left">
                              {row.judul}
                            </td>
                            {matriks.daftarBulan.map((b) =>
                              ([1, 2, 3, 4] as const).map((m) => {
                                const aktif =
                                  row.bulanKunci === b.kunci && row.mingguKe === m;
                                return (
                                  <td
                                    key={`${row.no}-${b.kunci}-${m}`}
                                    className={
                                      aktif
                                        ? "border border-naskah-garis bg-naskah-hijau-linimasa px-1 py-1 text-[8.5pt] font-semibold text-naskah-tinta"
                                        : "border border-naskah-garis px-1 py-1 text-[8.5pt]"
                                    }
                                  >
                                    {aktif ? row.labelTanggal : ""}
                                  </td>
                                );
                              }),
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Lampiran 2 & 3: Pratinjau Langsung Gambar & Dokumen */}
              <div className="space-y-6 text-[12pt]">
                <div className="space-y-3">
                  <p className="font-bold">Lampiran 2. CV. Pemateri</p>
                  <FragmentDaftarLampiran
                    kegiatanId={kegiatan.id}
                    nomorLampiran={2}
                    daftar={lampiran.filter((l) => l.jenis === "cv_pemateri")}
                    pesanKosong="Belum ada CV pemateri terunggah."
                    tampilkanJenis={false}
                  />
                </div>

                <div className="space-y-3">
                  <p className="font-bold">
                    Lampiran 3. Draft Flyer, Banner dan Sertifikat
                  </p>
                  <FragmentDaftarLampiran
                    kegiatanId={kegiatan.id}
                    nomorLampiran={3}
                    daftar={lampiran.filter((l) => l.jenis !== "cv_pemateri")}
                    pesanKosong="Belum ada draft desain terunggah."
                    tampilkanJenis
                  />
                </div>
              </div>
            </section>
          </LembarPratinjauA4>
        </article>
      </div>
    </div>
  );
}

interface HeaderNaskah {
  namaKegiatan: string;
  organisasi: string;
  bulanTahun: string;
}

function BlokTtdPengesahan({
  pengantar,
  jabatan,
  nama,
  identitas,
}: {
  pengantar?: string;
  jabatan: string;
  nama: string;
  identitas: string | null;
}) {
  return (
    <div className="break-inside-avoid">
      {pengantar ? <p>{pengantar}</p> : null}
      <p>{jabatan}</p>
      <div className="h-20" />
      <p className="font-bold">({nama})</p>
      <p>{identitas || "-"}</p>
    </div>
  );
}

function LembarPratinjauA4({
  labelHalaman,
  headerNaskah,
  pecahHalamanSetelah = false,
  children,
}: {
  labelHalaman: string;
  headerNaskah?: HeaderNaskah;
  pecahHalamanSetelah?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      className={
        pecahHalamanSetelah
          ? "space-y-2 print:space-y-0 print:break-after-page"
          : "space-y-2 print:space-y-0"
      }
    >
      <p className="px-1 font-sans text-xs font-medium text-muted-foreground print:hidden">
        {labelHalaman}
      </p>
      <div className="min-h-[26cm] rounded-lg border border-border bg-naskah-kertas px-5 pt-4 pb-6 shadow-sm sm:pt-[1.2cm] sm:pr-[2cm] sm:pb-[2cm] sm:pl-[3cm] print:min-h-0 print:rounded-none print:border-0 print:p-0 print:shadow-none">
        <table className="w-full table-fixed border-collapse">
          {headerNaskah ? (
            <thead className="table-header-group">
              <tr>
                <td className="p-0 pb-4 align-top print:pb-5">
                  <div
                    className="text-right text-[9.5pt] italic leading-[1.3] text-naskah-header"
                    style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
                  >
                    <p>{headerNaskah.namaKegiatan}</p>
                    <p>{headerNaskah.organisasi}</p>
                    <p>{headerNaskah.bulanTahun}</p>
                  </div>
                </td>
              </tr>
            </thead>
          ) : null}
          <tbody>
            <tr>
              <td className="p-0 align-top">
                <div className="space-y-6">{children}</div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}

function FragmentSiePanitia({
  namaSie,
  anggotaSie,
}: {
  namaSie: string;
  anggotaSie: Panitia[];
}) {
  return (
    <>
      <tr className="bg-naskah-amber font-bold">
        <td colSpan={4} className="border border-naskah-garis px-2 py-1">
          {namaSie}
        </td>
      </tr>
      {anggotaSie.map((p) => (
        <tr key={p.id} className="break-inside-avoid">
          <td className="border border-naskah-garis px-2 py-1">{p.nama}</td>
          <td className="border border-naskah-garis px-2 py-1">{p.identitas || "-"}</td>
          <td className="border border-naskah-garis px-2 py-1">{p.prodi || "-"}</td>
          <td className="border border-naskah-garis px-2 py-1">{p.jabatan}</td>
        </tr>
      ))}
    </>
  );
}

function FragmentSieRab({
  namaSie,
  items,
  mulaiNomor,
}: {
  namaSie: string;
  items: RabItem[];
  mulaiNomor: number;
}) {
  return (
    <>
      <tr className="bg-naskah-peach font-semibold">
        <td colSpan={8} className="border border-naskah-garis px-1.5 py-1 text-center">
          {namaSie}
        </td>
      </tr>
      {items.map((item, idx) => (
        <tr key={item.id} className="break-inside-avoid">
          <td className="border border-naskah-garis px-1 py-1 text-center">
            {mulaiNomor + idx}
          </td>
          <td className="border border-naskah-garis px-1 py-1">
            {item.tanggal ? formatTanggalPendek(item.tanggal) : "-"}
          </td>
          <td className="border border-naskah-garis px-1 py-1 text-left">
            {item.kelompok ?? "-"}
          </td>
          <td className="border border-naskah-garis px-1 py-1 text-left">
            {item.keterangan}
          </td>
          <td className="border border-naskah-garis px-1 py-1 text-center">
            {item.jumlah}
          </td>
          <td className="border border-naskah-garis px-1 py-1 text-center">
            {item.satuan}
          </td>
          <td className="whitespace-nowrap border border-naskah-garis px-1 py-1 text-right">
            {formatRupiah(item.harga)}
          </td>
          <td className="whitespace-nowrap border border-naskah-garis px-1 py-1 text-right">
            {formatRupiah(hitungTotalItemRab(item.jumlah, item.harga))}
          </td>
        </tr>
      ))}
    </>
  );
}

function apakahGambarLampiran(filePath: string): boolean {
  const lower = filePath.toLowerCase();
  return lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".png");
}

function labelJenisLampiran(jenis: Lampiran["jenis"]): string {
  switch (jenis) {
    case "cv_pemateri":
      return "CV Pemateri";
    case "flyer":
      return "Flyer";
    case "banner":
      return "Banner";
    case "sertifikat":
      return "Sertifikat";
  }
}

function FragmentDaftarLampiran({
  kegiatanId,
  nomorLampiran,
  daftar,
  pesanKosong,
  tampilkanJenis,
}: {
  kegiatanId: string;
  nomorLampiran: number;
  daftar: Lampiran[];
  pesanKosong: string;
  tampilkanJenis: boolean;
}) {
  if (daftar.length === 0) {
    return <p className="text-[10.5pt] text-muted-foreground">{pesanKosong}</p>;
  }

  return (
    <div className="space-y-6">
      {daftar.map((item, idx) => {
        const urlBerkas = `/api/proker/${kegiatanId}/lampiran/${item.id}`;
        const namaItem = tampilkanJenis
          ? `${labelJenisLampiran(item.jenis)} — ${item.label}`
          : item.label;
        const judulItem = `Lampiran ${nomorLampiran}.${idx + 1} ${namaItem}`;

        if (apakahGambarLampiran(item.file_path)) {
          return (
            <figure
              key={item.id}
              className="break-inside-avoid space-y-2 text-center"
            >
              <div className="mx-auto inline-block max-w-full overflow-hidden border border-naskah-garis bg-naskah-kertas">
                <Image
                  src={urlBerkas}
                  alt={judulItem}
                  unoptimized
                  loading="eager"
                  width={1200}
                  height={900}
                  className="mx-auto block h-auto max-h-[14cm] w-auto max-w-full object-contain"
                />
              </div>
              <figcaption
                className="text-center text-[11pt] font-normal text-naskah-tinta"
                style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
              >
                {judulItem}
              </figcaption>
            </figure>
          );
        }

        return (
          <PratinjauPdfCetak
            key={item.id}
            urlBerkas={urlBerkas}
            judul={judulItem}
          />
        );
      })}
    </div>
  );
}
