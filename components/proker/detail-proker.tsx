import {
  ArrowLeft,
  Download,
  FileEdit,
  FileText,
  History,
} from "lucide-react";
import Link from "next/link";
import { LencanaStatus } from "@/components/dashboard/lencana-status";
import { PanelKomentar } from "@/components/proker/panel-komentar";
import { StepperStatus } from "@/components/proker/stepper-status";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { DetailProkerLengkap } from "@/lib/data/detail";
import { labelAksiAktivitas } from "@/lib/data/detail-helpers";
import { formatRupiah, formatTanggalIndonesia } from "@/lib/format/indonesia";
import { hitungRingkasanRab } from "@/lib/validators/skema";

interface DetailProkerProps {
  detail: DetailProkerLengkap;
}

export function DetailProker({ detail }: DetailProkerProps) {
  const { proposal, versiRiwayat, komentar, riwayatAktivitas } = detail;
  const { kegiatan, dokumen, rabitem, departemenNama, bisaEdit } = proposal;
  const ringkasanRab = hitungRingkasanRab(rabitem);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1.5">
          <Link
            href="/dashboard"
            className="inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Kembali ke Dashboard
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              {kegiatan.nama}
            </h1>
            <LencanaStatus status={dokumen.status} />
            <Badge variant="outline">Versi v{dokumen.versi}</Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            {departemenNama} · {kegiatan.jenis} · Tema: {kegiatan.tema}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={`/api/proker/${kegiatan.id}/rab-xlsx`}
            className={buttonVariants({
              variant: "outline",
              className: "min-h-11 gap-2",
            })}
          >
            <Download className="size-4" aria-hidden="true" />
            Unduh RAB (.xlsx)
          </a>

          <Link
            href={`/proker/${kegiatan.id}/wizard`}
            className={buttonVariants({
              variant: bisaEdit ? "default" : "outline",
              className: "min-h-11 gap-2",
            })}
          >
            {bisaEdit ? (
              <>
                <FileEdit className="size-4" aria-hidden="true" />
                {dokumen.status === "revisi"
                  ? "Perbaiki Revisi di Wizard"
                  : "Lanjutkan Edit Wizard"}
              </>
            ) : (
              <>
                <FileText className="size-4" aria-hidden="true" />
                Lihat Isi &amp; Pratinjau (Baca Saja)
              </>
            )}
          </Link>
        </div>
      </div>

      {/* Stepper 7 Tahap */}
      <Card>
        <CardContent className="pt-4">
          <StepperStatus status={dokumen.status} tahap={dokumen.tahap} />
        </CardContent>
      </Card>

      {/* Ringkasan Proposal */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card size="sm">
          <CardHeader>
            <CardDescription>Total Pemasukan RAB</CardDescription>
            <CardTitle className="text-lg">
              {formatRupiah(ringkasanRab.totalPemasukan)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardDescription>Total Pengeluaran RAB</CardDescription>
            <CardTitle className="text-lg">
              {formatRupiah(ringkasanRab.totalPengeluaran)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardDescription>Sisa Dana</CardDescription>
            <CardTitle className="text-lg">
              {formatRupiah(ringkasanRab.sisaDana)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Panel Komentar & Revisi */}
      <Card>
        <CardHeader>
          <CardTitle>Komentar &amp; Catatan Revisi</CardTitle>
          <CardDescription>
            Tandai komentar yang sudah diperbaiki dan balas bila diperlukan sebelum
            mengajukan ulang.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <PanelKomentar
            kegiatanId={kegiatan.id}
            dokumenId={dokumen.id}
            komentar={komentar}
          />
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Riwayat Versi */}
        <Card>
          <CardHeader>
            <CardTitle>Riwayat Versi Dokumen</CardTitle>
            <CardDescription>
              Setiap pengajuan membuat arsip snapshot permanen yang tidak dapat diubah.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {versiRiwayat.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Belum pernah diajukan (masih versi awal v0).
              </p>
            ) : (
              <ul className="space-y-2.5">
                {versiRiwayat.map((v) => (
                  <li
                    key={v.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border bg-muted/20 px-3 py-2.5 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-foreground">
                        Versi v{v.versi}
                      </p>
                      <p className="text-muted-foreground">
                        Diajukan oleh {v.pengajuNama}
                      </p>
                    </div>
                    <span className="text-muted-foreground">
                      {formatTanggalIndonesia(v.diajukan_pada)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Riwayat Aktivitas */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <History className="size-4 text-primary" aria-hidden="true" />
              <CardTitle>Riwayat Aktivitas</CardTitle>
            </div>
            <CardDescription>
              Catatan kronologis seluruh perubahan dan pengajuan (permanen).
            </CardDescription>
          </CardHeader>
          <CardContent>
            {riwayatAktivitas.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                Belum ada riwayat aktivitas tercatat.
              </p>
            ) : (
              <ol className="space-y-2.5">
                {riwayatAktivitas.map((r) => (
                  <li
                    key={r.id}
                    className="rounded-lg border border-border bg-muted/20 px-3 py-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="font-semibold text-foreground">
                        {labelAksiAktivitas(r.aksi)}
                      </span>
                      <span className="text-[11px] text-muted-foreground">
                        {formatTanggalIndonesia(r.waktu)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-muted-foreground">
                      Pelaku: {r.pelakuNama}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
