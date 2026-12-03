"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Pencil,
  Printer,
} from "lucide-react";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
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
    <div className="space-y-6">
      {/* Daftar Periksa & Tombol Unduh/Cetak (disembunyikan saat print) */}
      <div className="print:hidden space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-muted/30 p-4">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Daftar Periksa Kelengkapan Proposal
            </h3>
            <p className="text-xs text-muted-foreground">
              Tata naskah mengikuti contoh resmi Proposal Tech to School &amp; RAB
              HIMTEKBI (Arial, ukuran A4).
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

      {/* Pratinjau Dokumen Tata Naskah Proposal (Arial / A4 mengikuti contoh Word) */}
      <article
        className="space-y-8 rounded-xl border border-border bg-naskah-kertas p-6 text-[12pt] leading-[1.5] text-naskah-tinta shadow-xs print:border-0 print:p-0 print:shadow-none sm:p-10"
        style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
      >
        {/* Halaman 1: Sampul Resmi Proposal (mengikuti tata letak gambar acuan UAM & HIMTEKBI) */}
        <header className="relative -mx-6 -mt-6 flex min-h-[820px] flex-col justify-between overflow-hidden rounded-t-xl border-b border-naskah-garis bg-naskah-kertas print:mx-0 print:mt-0 print:min-h-[252mm] print:rounded-none print:border-b-0 print:break-after-page sm:-mx-10 sm:-mt-10">
          {/* Blok Dekorasi Kanan Atas + Tahun */}
          <div className="relative flex items-start justify-between px-8 pt-10 sm:px-14 sm:pt-12">
            {/* Tanda siku halus + Logo UAM & HIMTEKBI */}
            <div className="relative pt-5">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 left-0 size-5 border-t border-l border-naskah-siku-sampul"
              />
              <div className="flex items-center gap-4 sm:gap-6">
                <Image
                  src="/images/logo-uam.png"
                  alt="Logo Universitas Anwar Medika"
                  width={96}
                  height={96}
                  className="size-20 object-contain sm:size-24"
                />
                <Image
                  src="/images/logo-himtekbi.png"
                  alt="Logo HIMTEKBI"
                  width={96}
                  height={96}
                  className="size-20 object-contain sm:size-24"
                />
              </div>
            </div>

            {/* Kotak Gradien Oranye-Emas Pojok Kanan Atas + Kotak Hijau */}
            <div
              aria-hidden="true"
              className="pointer-events-none -mt-10 -mr-8 flex flex-col items-end sm:-mt-12 sm:-mr-14"
            >
              <div
                className="flex h-40 w-36 items-center justify-center sm:h-44 sm:w-44"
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
              <div className="-mt-7 mr-28 flex items-end gap-2 sm:mr-36">
                <div
                  className="size-20 sm:size-24"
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

          {/* Judul & Tema Kegiatan (Rata Kiri di Tengah Halaman) */}
          <div className="my-auto px-10 py-10 text-left sm:px-20">
            <h2
              className="text-[24pt] font-black italic leading-tight tracking-tight text-naskah-tinta"
              style={{ fontFamily: '"Arial Black", Arial, sans-serif' }}
            >
              {kegiatan.nama}
            </h2>
            <p className="mt-6 max-w-xl text-[13pt] leading-relaxed text-naskah-tinta">
              &ldquo;{kegiatan.tema || "-"}&rdquo;
            </p>
          </div>

          {/* Keterangan Pengaju & Footer 2 Warna (Hijau & Kuning Emas) */}
          <div className="space-y-10">
            <div className="px-10 text-left text-[12pt] leading-relaxed text-naskah-tinta sm:px-20">
              <p>Diajukan Oleh:</p>
              <p>Himpunan Mahasiswa Teknologi dan Bisnis</p>
              {kegiatan.kerja_sama && mitraNama ? (
                <p className="text-[11pt]">Bekerja sama dengan: {mitraNama}</p>
              ) : null}
            </div>

            <div className="grid grid-cols-[2fr_3fr]">
              <div className="flex items-center justify-center bg-naskah-hijau-sampul px-4 py-5 text-center">
                <span className="text-[13pt] font-bold tracking-tight text-naskah-putih sm:text-[15pt]">
                  www.uam.ac.id
                </span>
              </div>
              <div className="flex flex-col items-center justify-center bg-naskah-amber px-4 py-3 text-center text-[9.5pt] leading-[1.35] text-naskah-tinta">
                <p className="text-[10pt] font-bold">UNIVERSITAS ANWAR MEDIKA</p>
                <p>Jalan Raya By Pass Krian KM. 33</p>
                <p>Balongbendo, Sidoarjo, 61263</p>
                <p>Telp. (031) 99892096 - 082233362014</p>
              </div>
            </div>
          </div>
        </header>

        {/* Lembar Pengesahan Proposal (Tata Letak 2 Kolom Tech to School, Arial 14pt) */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex-1 text-center">
              <h3 className="text-[14pt] font-bold uppercase">
                LEMBAR PENGESAHAN PROPOSAL
              </h3>
              <p className="text-[14pt] font-bold italic uppercase">
                {kegiatan.nama}
              </p>
            </div>
            <TombolEdit
              tahap={2}
              bisaEdit={bisaEdit}
              onEditTahap={onEditTahap}
            />
          </div>

          <p className="text-left text-[12pt]">
            Sidoarjo, {formatTanggalPendek(dokumen.diperbarui_pada)}
          </p>

          <div className="grid grid-cols-1 gap-6 pt-2 text-center text-[12pt] sm:grid-cols-2">
            {ttdHima ? (
              <div>
                <p>{ttdHima.jabatan}</p>
                <div className="h-14" />
                <p className="font-bold">({ttdHima.nama})</p>
                <p>{ttdHima.identitas || "-"}</p>
              </div>
            ) : null}

            {ttdKetua ? (
              <div>
                <p>Ketua Panitia</p>
                <div className="h-14" />
                <p className="font-bold">({ttdKetua.nama})</p>
                <p>{ttdKetua.identitas || "-"}</p>
              </div>
            ) : null}

            {ttdDpm ? (
              <div>
                <p>Mengetahui,</p>
                <p>{ttdDpm.jabatan}</p>
                <div className="h-14" />
                <p className="font-bold">({ttdDpm.nama})</p>
                <p>{ttdDpm.identitas || "-"}</p>
              </div>
            ) : null}

            {ttdBem ? (
              <div>
                <p>Penanggungjawab Kegiatan,</p>
                <p>{ttdBem.jabatan}</p>
                <div className="h-14" />
                <p className="font-bold">({ttdBem.nama})</p>
                <p>{ttdBem.identitas || "-"}</p>
              </div>
            ) : null}
          </div>

          {ttdMenyetujui.length > 0 ? (
            <div className="space-y-4 pt-2 text-center text-[12pt]">
              <p>Menyetujui,</p>
              <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                {ttdMenyetujui.map((p) => (
                  <div key={p.id}>
                    <p>{p.jabatan}</p>
                    <div className="h-14" />
                    <p className="font-bold">({p.nama})</p>
                    <p>{p.identitas || "-"}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        {/* Judul & Tema Isi */}
        <section className="space-y-1 border-t border-naskah-garis pt-6 text-center">
          <div className="flex items-center justify-between gap-2">
            <h3 className="flex-1 text-[12pt] font-bold italic">
              {kegiatan.nama}
            </h3>
            <TombolEdit
              tahap={1}
              bisaEdit={bisaEdit}
              onEditTahap={onEditTahap}
            />
          </div>
          <p className="text-[12pt]">&ldquo;{kegiatan.tema || "-"}&rdquo;</p>
        </section>

        {/* A. Latar Belakang, B. Tujuan, C. Sasaran */}
        <section className="space-y-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-[12pt] font-bold">
                A. Latar Belakang Kegiatan
              </h3>
              <TombolEdit
                tahap={3}
                bisaEdit={bisaEdit}
                onEditTahap={onEditTahap}
              />
            </div>
            <p className="whitespace-pre-line text-justify text-[12pt]">
              {dokumen.isi.latar_belakang || "-"}
            </p>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-[12pt] font-bold">B. Tujuan Kegiatan</h3>
            <p className="text-[12pt]">
              Kegiatan {kegiatan.nama} bertujuan untuk :
            </p>
            <ol className="list-decimal space-y-1 pl-6 text-justify text-[12pt]">
              {(dokumen.isi.tujuan ?? []).map((t, i) => (
                <li key={i}>{t}</li>
              ))}
            </ol>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-[12pt] font-bold">C. Sasaran Kegiatan</h3>
            <p className="text-justify text-[12pt]">
              {dokumen.isi.sasaran || "-"} (Target peserta:{" "}
              {kegiatan.target_peserta} peserta).
            </p>
          </div>
        </section>

        {/* D. Waktu Pelaksanaan */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[12pt] font-bold">D. Waktu Pelaksanaan</h3>
            <TombolEdit
              tahap={4}
              bisaEdit={bisaEdit}
              onEditTahap={onEditTahap}
            />
          </div>
          <div className="space-y-3 text-[12pt]">
            {pelaksanaan.map((j, idx) => (
              <div key={j.id} className="space-y-0.5">
                {pelaksanaan.length > 1 ? (
                  <p className="font-bold">Pelaksanaan Gelombang {idx + 1}</p>
                ) : null}
                <div className="grid grid-cols-[130px_12px_1fr]">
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

        {/* E. Susunan Panitia */}
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[12pt] font-bold">E. Susunan Panitia</h3>
            <TombolEdit
              tahap={5}
              bisaEdit={bisaEdit}
              onEditTahap={onEditTahap}
            />
          </div>

          <div className="space-y-1 text-[12pt]">
            {panitiaIntiDanPimpinan.map((p) => (
              <div key={p.id} className="grid grid-cols-[180px_12px_1fr]">
                <span>{p.jabatan}</span>
                <span>:</span>
                <span>
                  {p.nama}
                  {p.identitas ? ` (${p.identitas})` : ""}
                  {p.prodi && p.prodi !== "-" ? ` – ${p.prodi}` : ""}
                </span>
              </div>
            ))}
          </div>

          {panitiaSie.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse border border-naskah-garis text-left text-[11pt]">
                <thead>
                  <tr>
                    <th className="border border-naskah-garis p-2 font-bold">Nama</th>
                    <th className="border border-naskah-garis p-2 font-bold">NIM</th>
                    <th className="border border-naskah-garis p-2 font-bold">Prodi</th>
                    <th className="border border-naskah-garis p-2 font-bold">Jabatan</th>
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
              tahap={6}
              bisaEdit={bisaEdit}
              onEditTahap={onEditTahap}
            />
          </div>

          <div className="space-y-5 text-[11pt]">
            <div>
              <table className="w-full border-collapse border border-naskah-garis text-center">
                <thead>
                  <tr className="bg-naskah-amber font-bold">
                    <th colSpan={5} className="border border-naskah-garis p-1.5">
                      Pemasukan
                    </th>
                  </tr>
                  <tr className="bg-naskah-peach font-normal">
                    <th className="border border-naskah-garis p-1.5">Keterangan</th>
                    <th className="border border-naskah-garis p-1.5">Qyt</th>
                    <th className="border border-naskah-garis p-1.5">Satuan</th>
                    <th className="border border-naskah-garis p-1.5">Biaya</th>
                    <th className="border border-naskah-garis p-1.5">Jumlah</th>
                  </tr>
                </thead>
                <tbody>
                  {pemasukan.map((item) => (
                    <tr key={item.id}>
                      <td className="border border-naskah-garis p-1.5 text-left">
                        {item.sumber_atau_sie}
                        {item.keterangan ? ` - ${item.keterangan}` : ""}
                      </td>
                      <td className="border border-naskah-garis p-1.5">
                        {item.jumlah}
                      </td>
                      <td className="border border-naskah-garis p-1.5">
                        {item.satuan}
                      </td>
                      <td className="border border-naskah-garis p-1.5 text-right">
                        {formatRupiah(item.harga)}
                      </td>
                      <td className="border border-naskah-garis p-1.5 text-right">
                        {formatRupiah(hitungTotalItemRab(item.jumlah, item.harga))}
                      </td>
                    </tr>
                  ))}
                  <tr className="font-bold">
                    <td colSpan={4} className="border border-naskah-garis p-1.5">
                      Total
                    </td>
                    <td className="border border-naskah-garis p-1.5 text-right">
                      {formatRupiah(ringkasanRab.totalPemasukan)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div>
              <table className="w-full border-collapse border border-naskah-garis text-center">
                <thead>
                  <tr className="bg-naskah-amber font-bold">
                    <th colSpan={8} className="border border-naskah-garis p-1.5">
                      Pengeluaran
                    </th>
                  </tr>
                  <tr className="font-normal">
                    <th className="border border-naskah-garis p-1.5">No.</th>
                    <th className="border border-naskah-garis p-1.5">Tanggal</th>
                    <th className="border border-naskah-garis p-1.5">Kegiatan</th>
                    <th className="border border-naskah-garis p-1.5">Keterangan</th>
                    <th className="border border-naskah-garis p-1.5">Jumlah</th>
                    <th className="border border-naskah-garis p-1.5">Satuan</th>
                    <th className="border border-naskah-garis p-1.5">Biaya</th>
                    <th className="border border-naskah-garis p-1.5">Total</th>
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
                    <td colSpan={7} className="border border-naskah-garis p-1.5">
                      Sub Total
                    </td>
                    <td className="border border-naskah-garis p-1.5 text-right">
                      {formatRupiah(ringkasanRab.totalPengeluaran)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="max-w-md">
              <table className="w-full border-collapse border border-naskah-garis text-center">
                <thead>
                  <tr className="bg-naskah-amber font-bold">
                    <th colSpan={3} className="border border-naskah-garis p-1.5">
                      Rancangan
                    </th>
                  </tr>
                  <tr className="bg-naskah-peach font-normal">
                    <th className="border border-naskah-garis p-1.5">No</th>
                    <th className="border border-naskah-garis p-1.5">Keterangan</th>
                    <th className="border border-naskah-garis p-1.5">Nominal</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-naskah-garis p-1.5">1</td>
                    <td className="border border-naskah-garis p-1.5">Pemasukan</td>
                    <td className="border border-naskah-garis p-1.5 text-right">
                      {formatRupiah(ringkasanRab.totalPemasukan)}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-naskah-garis p-1.5">2</td>
                    <td className="border border-naskah-garis p-1.5">Pengeluaran</td>
                    <td className="border border-naskah-garis p-1.5 text-right">
                      {formatRupiah(ringkasanRab.totalPengeluaran)}
                    </td>
                  </tr>
                  <tr>
                    <td className="border border-naskah-garis p-1.5">3</td>
                    <td className="border border-naskah-garis p-1.5">
                      {kegiatan.kerja_sama && mitraNama
                        ? `Sisa Masuk Kas HIMTEKBI & ${mitraNama}`
                        : "Sisa Masuk Kas HIMTEKBI"}
                    </td>
                    <td className="border border-naskah-garis p-1.5 text-right">
                      {formatRupiah(ringkasanRab.sisaDana)}
                    </td>
                  </tr>
                  <tr className="font-bold">
                    <td colSpan={2} className="border border-naskah-garis p-1.5">
                      Sisa
                    </td>
                    <td className="border border-naskah-garis p-1.5 text-right">
                      {formatRupiah(0)}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* G. Susunan Acara */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[12pt] font-bold">G. Susunan Acara</h3>
            <TombolEdit
              tahap={7}
              bisaEdit={bisaEdit}
              onEditTahap={onEditTahap}
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-naskah-garis text-left text-[11pt]">
              <thead>
                <tr className="bg-naskah-kuning font-bold">
                  <th className="border border-naskah-garis p-1.5">HARI/TANGGAL</th>
                  <th className="border border-naskah-garis p-1.5">WAKTU (WIB)</th>
                  <th className="border border-naskah-garis p-1.5">KEGIATAN</th>
                  <th className="border border-naskah-garis p-1.5">PJ</th>
                </tr>
              </thead>
              <tbody>
                {persiapan.length > 0 ? (
                  <>
                    <tr className="font-bold">
                      <td colSpan={4} className="border border-naskah-garis p-1.5">
                        RUNDOWN PRA ACARA
                      </td>
                    </tr>
                    {persiapan.map((p) => (
                      <tr key={p.id}>
                        <td className="border border-naskah-garis p-1.5">
                          {formatTanggalIndonesia(
                            new Date(`${p.tanggal}T12:00:00+07:00`),
                          )}
                        </td>
                        <td className="border border-naskah-garis p-1.5">-</td>
                        <td className="border border-naskah-garis p-1.5">
                          {p.acara}
                          {p.keterangan ? ` (${p.keterangan})` : ""}
                        </td>
                        <td className="border border-naskah-garis p-1.5">-</td>
                      </tr>
                    ))}
                  </>
                ) : null}

                <tr className="bg-naskah-amber font-bold">
                  <td colSpan={4} className="border border-naskah-garis p-1.5 uppercase">
                    RUNDOWN ACARA {kegiatan.nama}
                  </td>
                </tr>
                {rundown.map((r) => (
                  <tr key={r.id}>
                    <td className="border border-naskah-garis p-1.5">
                      {formatTanggalIndonesia(
                        new Date(`${r.tanggal}T12:00:00+07:00`),
                      )}
                    </td>
                    <td className="border border-naskah-garis p-1.5">
                      {r.jam_mulai ?? "-"} – {r.jam_selesai ?? "-"}
                    </td>
                    <td className="border border-naskah-garis p-1.5">{r.acara}</td>
                    <td className="border border-naskah-garis p-1.5">{namaPj(r)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* H. Penutup */}
        <section className="space-y-2 text-[12pt]">
          <h3 className="text-[12pt] font-bold">H. Penutup</h3>
          <p className="text-justify">
            Demikian proposal ini kami buat, kami mengharapkan adanya dukungan dari
            pimpinan Universitas Anwar Medika agar kegiatan{" "}
            <strong>{kegiatan.nama}</strong> ini dapat berjalan dengan baik dan sesuai
            dengan yang diharapkan.
          </p>
        </section>

        {/* LAMPIRAN */}
        <section className="space-y-5 border-t border-naskah-garis pt-6">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[12pt] font-bold uppercase">LAMPIRAN</h3>
            <TombolEdit
              tahap={8}
              bisaEdit={bisaEdit}
              onEditTahap={onEditTahap}
            />
          </div>

          {/* Lampiran 1: Matriks Linimasa Bulan x Minggu 1-4 */}
          <div className="space-y-2 text-[11pt]">
            <p className="font-bold">Lampiran 1 Linimasa Kegiatan</p>
            {matriks.baris.length === 0 ? (
              <p className="text-muted-foreground">Belum ada jadwal kegiatan.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse border border-naskah-garis text-center">
                  <thead>
                    <tr>
                      <th rowSpan={3} className="border border-naskah-garis p-1.5">
                        No
                      </th>
                      <th
                        rowSpan={3}
                        className="border border-naskah-garis p-1.5 text-left"
                      >
                        Nama Kegiatan
                      </th>
                      {matriks.daftarBulan.map((b) => (
                        <th
                          key={b.kunci}
                          colSpan={4}
                          className="border border-naskah-garis p-1.5"
                        >
                          {b.labelBulan}
                        </th>
                      ))}
                    </tr>
                    <tr className="text-[10pt]">
                      {matriks.daftarBulan.map((b) => (
                        <th
                          key={`${b.kunci}-minggu`}
                          colSpan={4}
                          className="border border-naskah-garis px-1.5 py-0.5 font-normal"
                        >
                          Minggu
                        </th>
                      ))}
                    </tr>
                    <tr className="text-[10pt]">
                      {matriks.daftarBulan.map((b) =>
                        ([1, 2, 3, 4] as const).map((m) => (
                          <th
                            key={`${b.kunci}-${m}`}
                            className="border border-naskah-garis px-1.5 py-1"
                          >
                            {m}
                          </th>
                        )),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {matriks.baris.map((row) => (
                      <tr key={`${row.no}-${row.judul}`}>
                        <td className="border border-naskah-garis p-1.5">{row.no}.</td>
                        <td className="border border-naskah-garis p-1.5 text-left">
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
                                    ? "border border-naskah-garis bg-naskah-hijau-linimasa px-1.5 py-1 text-[10pt] font-semibold text-naskah-putih"
                                    : "border border-naskah-garis px-1.5 py-1 text-[10pt]"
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

          {/* Lampiran 2 & 3 */}
          <div className="space-y-3 text-[12pt]">
            <p className="font-bold">Lampiran 2. CV. Pemateri</p>
            <div className="flex flex-wrap gap-2">
              {lampiran.filter((l) => l.jenis === "cv_pemateri").length === 0 ? (
                <span className="text-xs text-muted-foreground">
                  Belum ada CV pemateri terunggah.
                </span>
              ) : (
                lampiran
                  .filter((l) => l.jenis === "cv_pemateri")
                  .map((l) => (
                    <Badge key={l.id} variant="outline" className="font-sans">
                      {l.label}
                    </Badge>
                  ))
              )}
            </div>

            <p className="pt-2 font-bold">
              Lampiran 3. Draft Flyer, Banner dan Sertifikat
            </p>
            <div className="flex flex-wrap gap-2">
              {lampiran.filter((l) => l.jenis !== "cv_pemateri").length === 0 ? (
                <span className="text-xs text-muted-foreground">
                  Belum ada draft desain terunggah.
                </span>
              ) : (
                lampiran
                  .filter((l) => l.jenis !== "cv_pemateri")
                  .map((l) => (
                    <Badge key={l.id} variant="outline" className="font-sans">
                      {l.jenis}: {l.label}
                    </Badge>
                  ))
              )}
            </div>
          </div>
        </section>
      </article>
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
        <td colSpan={4} className="border border-naskah-garis p-1.5">
          {namaSie}
        </td>
      </tr>
      {anggotaSie.map((p) => (
        <tr key={p.id}>
          <td className="border border-naskah-garis p-1.5">{p.nama}</td>
          <td className="border border-naskah-garis p-1.5">{p.identitas || "-"}</td>
          <td className="border border-naskah-garis p-1.5">{p.prodi || "-"}</td>
          <td className="border border-naskah-garis p-1.5">{p.jabatan}</td>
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
        <td colSpan={8} className="border border-naskah-garis p-1.5 text-center">
          {namaSie}
        </td>
      </tr>
      {items.map((item, idx) => (
        <tr key={item.id}>
          <td className="border border-naskah-garis p-1.5 text-center">
            {mulaiNomor + idx}
          </td>
          <td className="border border-naskah-garis p-1.5">
            {item.tanggal ? formatTanggalPendek(item.tanggal) : "-"}
          </td>
          <td className="border border-naskah-garis p-1.5 text-left">
            {item.kelompok ?? "-"}
          </td>
          <td className="border border-naskah-garis p-1.5 text-left">
            {item.keterangan}
          </td>
          <td className="border border-naskah-garis p-1.5 text-center">
            {item.jumlah}
          </td>
          <td className="border border-naskah-garis p-1.5 text-center">
            {item.satuan}
          </td>
          <td className="border border-naskah-garis p-1.5 text-right">
            {formatRupiah(item.harga)}
          </td>
          <td className="border border-naskah-garis p-1.5 text-right">
            {formatRupiah(hitungTotalItemRab(item.jumlah, item.harga))}
          </td>
        </tr>
      ))}
    </>
  );
}
