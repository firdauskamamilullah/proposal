"use client";

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileEdit,
  FolderPlus,
  MessageSquareWarning,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { DialogBuatProker } from "@/components/dashboard/dialog-buat-proker";
import {
  labelTahap,
  LencanaStatus,
} from "@/components/dashboard/lencana-status";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  saringDaftarProker,
  type FilterStatusDashboard,
  type RingkasanKartuDashboard,
  type RingkasanProkerItem,
} from "@/lib/data/proker-helpers";
import { normalisasiTahapWizard } from "@/lib/data/wizard-helpers";
import { formatTanggalPendek } from "@/lib/format/indonesia";
import type { OrganisasiMitra } from "@/lib/types/database";

interface DashboardDepartemenProps {
  namaPengguna: string;
  departemenNama: string;
  daftarProker: RingkasanProkerItem[];
  ringkasan: RingkasanKartuDashboard;
  daftarMitra: OrganisasiMitra[];
}

const PILIHAN_FILTER: { id: FilterStatusDashboard; label: string }[] = [
  { id: "semua", label: "Semua" },
  { id: "draft", label: "Draft" },
  { id: "menunggu_bph", label: "Menunggu BPH" },
  { id: "revisi", label: "Perlu Revisi" },
  { id: "selesai", label: "Selesai" },
];

export function DashboardDepartemen({
  namaPengguna,
  departemenNama,
  daftarProker,
  ringkasan,
  daftarMitra,
}: DashboardDepartemenProps) {
  const [filterStatus, setFilterStatus] =
    useState<FilterStatusDashboard>("semua");
  const [kataKunci, setKataKunci] = useState("");

  const hasilSaring = useMemo(
    () =>
      saringDaftarProker(daftarProker, {
        status: filterStatus,
        kataKunci,
      }),
    [daftarProker, filterStatus, kataKunci],
  );

  const toggleFilter = (target: FilterStatusDashboard) => {
    setFilterStatus((aktif) => (aktif === target ? "semua" : target));
  };

  return (
    <div className="space-y-6">
      {/* Kepala Halaman */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Dashboard Departemen
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Halo, <span className="font-medium text-foreground">{namaPengguna}</span> ·{" "}
            {departemenNama}
          </p>
        </div>

        <DialogBuatProker
          departemenNama={departemenNama}
          daftarMitra={daftarMitra}
        />
      </div>

      {/* Kartu Ringkasan (PRD 7.2) */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <button
          type="button"
          onClick={() => toggleFilter("draft")}
          className={`rounded-xl border bg-card p-4 text-left shadow-xs transition-all hover:border-primary/40 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            filterStatus === "draft" ? "border-primary ring-2 ring-primary/25" : "border-border"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
            <span>Draft</span>
            <span
              className="flex size-7 items-center justify-center rounded-lg"
              style={{
                backgroundColor: "var(--status-draft-bg)",
                color: "var(--status-draft-fg)",
              }}
            >
              <FileEdit className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {ringkasan.draft}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Belum diajukan</p>
        </button>

        <button
          type="button"
          onClick={() => toggleFilter("menunggu_bph")}
          className={`rounded-xl border bg-card p-4 text-left shadow-xs transition-all hover:border-primary/40 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            filterStatus === "menunggu_bph"
              ? "border-primary ring-2 ring-primary/25"
              : "border-border"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
            <span>Menunggu BPH</span>
            <span
              className="flex size-7 items-center justify-center rounded-lg"
              style={{
                backgroundColor: "var(--status-diajukan-bg)",
                color: "var(--status-diajukan-fg)",
              }}
            >
              <Clock className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {ringkasan.menungguBph}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Sedang diperiksa</p>
        </button>

        {/* Kartu Perlu Revisi dibuat menonjol sesuai PRD 7.2 */}
        <button
          type="button"
          onClick={() => toggleFilter("revisi")}
          style={{
            backgroundColor: "var(--status-revisi-bg)",
            color: "var(--status-revisi-fg)",
          }}
          className={`rounded-xl border p-4 text-left shadow-xs transition-all hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            filterStatus === "revisi"
              ? "border-current ring-2 ring-current/40"
              : "border-current/30"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold">
            <span>Perlu Revisi</span>
            <span className="flex size-7 items-center justify-center rounded-lg bg-card/70">
              <AlertTriangle className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold">{ringkasan.perluRevisi}</p>
          <p className="mt-1 text-xs font-medium">
            {ringkasan.komentarBelumSelesai > 0
              ? `${ringkasan.komentarBelumSelesai} komentar belum selesai`
              : "Tidak ada komentar aktif"}
          </p>
        </button>

        <button
          type="button"
          onClick={() => toggleFilter("selesai")}
          className={`rounded-xl border bg-card p-4 text-left shadow-xs transition-all hover:border-primary/40 hover:shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            filterStatus === "selesai"
              ? "border-primary ring-2 ring-primary/25"
              : "border-border"
          }`}
        >
          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
            <span>Selesai</span>
            <span
              className="flex size-7 items-center justify-center rounded-lg"
              style={{
                backgroundColor: "var(--status-selesai-bg)",
                color: "var(--status-selesai-fg)",
              }}
            >
              <CheckCircle2 className="size-4" aria-hidden="true" />
            </span>
          </div>
          <p className="mt-2 text-2xl font-bold text-foreground">
            {ringkasan.selesai}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">Disetujui / arsip</p>
        </button>
      </div>

      {/* Penyaring Status & Pencarian Nama */}
      <Card>
        <CardHeader className="gap-4 pb-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <div>
              <CardTitle>Daftar Program Kerja</CardTitle>
              <CardDescription>
                Klik proker berstatus Draft atau Revisi untuk melanjutkan pengisian wizard.
              </CardDescription>
            </div>

            <div className="relative w-full md:max-w-xs">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                value={kataKunci}
                onChange={(e) => setKataKunci(e.target.value)}
                placeholder="Cari nama kegiatan..."
                aria-label="Cari nama kegiatan"
                className="min-h-11 pl-9"
              />
            </div>
          </div>

          <div
            role="group"
            aria-label="Penyaring status proker"
            className="flex flex-wrap gap-2"
          >
            {PILIHAN_FILTER.map((pilihan) => {
              const aktif = filterStatus === pilihan.id;
              return (
                <button
                  key={pilihan.id}
                  type="button"
                  aria-pressed={aktif}
                  onClick={() => setFilterStatus(pilihan.id)}
                  className={`min-h-11 rounded-full border px-4 text-xs font-medium transition-colors ${
                    aktif
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  {pilihan.label}
                </button>
              );
            })}
          </div>
        </CardHeader>

        <CardContent>
          {daftarProker.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 px-4 py-12 text-center">
              <FolderPlus
                className="size-10 text-muted-foreground"
                aria-hidden="true"
              />
              <h2 className="mt-3 text-base font-semibold text-foreground">
                Belum ada proker untuk departemen ini
              </h2>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                Mulai buat proposal kegiatan pertama Anda tanpa perlu Word atau Excel.
              </p>
              <div className="mt-5">
                <DialogBuatProker
                  departemenNama={departemenNama}
                  daftarMitra={daftarMitra}
                />
              </div>
            </div>
          ) : hasilSaring.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border px-4 py-10 text-center">
              <p className="text-sm font-medium text-foreground">
                Tidak ada proker yang cocok dengan pencarian atau penyaring ini.
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setFilterStatus("semua");
                  setKataKunci("");
                }}
                className="mt-4 min-h-11"
              >
                Tampilkan Semua Proker
              </Button>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {hasilSaring.map((item) => {
                const bisaEdit =
                  item.status === "draft" || item.status === "revisi";
                const tujuan = bisaEdit
                  ? `/proker/${item.kegiatanId}/wizard`
                  : `/proker/${item.kegiatanId}`;

                return (
                  <li key={item.kegiatanId}>
                    <Link
                      href={tujuan}
                      className="flex min-h-16 flex-col gap-3 rounded-lg px-2 py-4 transition-colors hover:bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-row sm:items-center sm:justify-between sm:px-3"
                    >
                      <div className="min-w-0 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-foreground sm:text-base">
                            {item.nama}
                          </span>
                          <LencanaStatus status={item.status} />
                          {item.status === "revisi" &&
                          item.komentarBelumSelesai > 0 ? (
                            <span
                              className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium"
                              style={{
                                backgroundColor: "var(--status-revisi-bg)",
                                color: "var(--status-revisi-fg)",
                              }}
                            >
                              <MessageSquareWarning
                                className="size-3.5"
                                aria-hidden="true"
                              />
                              {item.komentarBelumSelesai} komentar
                            </span>
                          ) : null}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                          <span>{item.jenis}</span>
                          <span aria-hidden="true">·</span>
                          <span>Tahap: {labelTahap(item.tahap)}</span>
                          <span aria-hidden="true">·</span>
                          <span>Versi v{item.versi}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            Diperbarui {formatTanggalPendek(item.diperbaruiPada)}
                          </span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-primary">
                        <span>
                          {bisaEdit
                            ? `Lanjut Wizard (Tahap ${normalisasiTahapWizard(item.tahapFormTerakhir)}/5)`
                            : "Lihat Status & Detail"}
                        </span>
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </div>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
