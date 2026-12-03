"use client";

import { Download, Info, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CONTOH_SIE_PENGELUARAN } from "@/lib/data/wizard-m5-helpers";
import { formatRupiah, hitungTotalItemRab } from "@/lib/format/indonesia";
import type { RabItem } from "@/lib/types/database";
import { hitungRingkasanRab, SUMBER_PEMASUKAN } from "@/lib/validators/skema";

interface Tahap6Props {
  kegiatanId: string;
  items: RabItem[];
  targetPeserta: number;
  kerjaSama: boolean;
  mitraNama: string | null;
  bisaEdit: boolean;
  onSebelumUnduh?: () => Promise<boolean>;
  onUbah: (baru: RabItem[]) => void;
}

function buatIdRab(): string {
  return `rab-${crypto.randomUUID()}`;
}

export function Tahap6Rab({
  kegiatanId,
  items,
  targetPeserta,
  kerjaSama,
  mitraNama,
  bisaEdit,
  onSebelumUnduh,
  onUbah,
}: Tahap6Props) {
  const [sedangUnduh, setSedangUnduh] = useState(false);

  const unduhExcel = async () => {
    setSedangUnduh(true);
    try {
      if (onSebelumUnduh) {
        await onSebelumUnduh();
      }
      const res = await fetch(`/api/proker/${kegiatanId}/rab-xlsx`);
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const cd = res.headers.get("Content-Disposition") ?? "";
      const matchNama = cd.match(/filename="([^"]+)"/);
      link.download = matchNama?.[1] ?? "RAB-proposal.xlsx";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } finally {
      setSedangUnduh(false);
    }
  };
  const pemasukan = items.filter((i) => i.tipe === "pemasukan");
  const pengeluaran = items.filter((i) => i.tipe === "pengeluaran");
  const ringkasan = hitungRingkasanRab(items);

  const tambahPemasukan = (sumber: string) => {
    const jumlahAwal =
      sumber === "HTM Peserta" && targetPeserta > 0 ? targetPeserta : 1;
    const baris: RabItem = {
      id: buatIdRab(),
      kegiatan_id: kegiatanId,
      tipe: "pemasukan",
      sumber_atau_sie: sumber,
      kelompok: null,
      keterangan: sumber === "HTM Peserta" ? "Kontribusi peserta" : "",
      tanggal: null,
      jumlah: jumlahAwal,
      satuan: sumber === "HTM Peserta" ? "orang" : "paket",
      harga: 0,
      urutan: items.length + 1,
    };
    onUbah([...items, baris]);
  };

  const tambahPengeluaran = (sie: string) => {
    const baris: RabItem = {
      id: buatIdRab(),
      kegiatan_id: kegiatanId,
      tipe: "pengeluaran",
      sumber_atau_sie: sie,
      kelompok: "",
      keterangan: "",
      tanggal: null,
      jumlah: 1,
      satuan: "buah",
      harga: 0,
      urutan: items.length + 1,
    };
    onUbah([...items, baris]);
  };

  const ubahItem = (id: string, patch: Partial<RabItem>) => {
    onUbah(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const hapusItem = (id: string) => {
    onUbah(items.filter((item) => item.id !== id));
  };

  return (
    <div className="space-y-6">
      {/* Ringkasan Keuangan Otomatis (BR-4 & BR-9) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">
            Total Pemasukan
          </p>
          <p className="mt-1 text-xl font-semibold text-foreground">
            {formatRupiah(ringkasan.totalPemasukan)}
          </p>
        </div>

        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">
            Total Pengeluaran
          </p>
          <p className="mt-1 text-xl font-semibold text-foreground">
            {formatRupiah(ringkasan.totalPengeluaran)}
          </p>
        </div>

        <div
          className="rounded-xl border p-4"
          style={
            ringkasan.sisaDana < 0
              ? {
                  backgroundColor: "var(--status-revisi-bg)",
                  color: "var(--status-revisi-fg)",
                  borderColor: "currentColor",
                }
              : {
                  backgroundColor: "var(--status-disetujui-bg)",
                  color: "var(--status-disetujui-fg)",
                  borderColor: "currentColor",
                }
          }
        >
          <p className="text-xs font-semibold">
            Sisa Dana{" "}
            {kerjaSama && mitraNama
              ? `(HIMTEKBI & ${mitraNama})`
              : "(Otomatis)"}
          </p>
          <p className="mt-1 text-xl font-bold">
            {formatRupiah(ringkasan.sisaDana)}
          </p>
        </div>
      </div>

      {/* Penanda info non-pemblokir (BR-9) + Tombol Unduh Excel */}
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/30 p-3.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-2 text-xs text-muted-foreground">
          <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <span>
            {ringkasan.sisaDana < 0
              ? "Info: Sisa dana saat ini minus (defisit). Penanda ini hanya informasi dan tidak memblokir pengajuan."
              : ringkasan.sisaDana > 0
                ? "Info: Anggaran mengalami surplus. Total selalu dihitung otomatis dari jumlah dikali harga."
                : "Info: Pemasukan dan pengeluaran seimbang (Rp. 0)."}
          </span>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={sedangUnduh}
          onClick={() => void unduhExcel()}
          className="min-h-11 shrink-0 gap-2 text-xs"
        >
          <Download className="size-4" aria-hidden="true" />
          {sedangUnduh ? "Menyiapkan .xlsx..." : "Unduh RAB (.xlsx)"}
        </Button>
      </div>

      {/* Bagian A: Pemasukan */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              A. Pemasukan per Sumber Dana
            </h3>
            <p className="text-xs text-muted-foreground">
              Baris HTM Peserta mengambil jumlah awal {targetPeserta} peserta dari Tahap 3.
            </p>
          </div>
          {bisaEdit ? (
            <div className="flex flex-wrap gap-1.5">
              {SUMBER_PEMASUKAN.map((s) => (
                <Button
                  key={s}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => tambahPemasukan(s)}
                  className="min-h-11 gap-1 text-xs"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  {s}
                </Button>
              ))}
            </div>
          ) : null}
        </div>

        {pemasukan.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
            Belum ada item pemasukan. Pilih salah satu sumber dana di atas.
          </p>
        ) : (
          <ul className="space-y-3">
            {pemasukan.map((item) => {
              const subtotal = hitungTotalItemRab(item.jumlah, item.harga);
              return (
                <li
                  key={item.id}
                  className="space-y-3 rounded-xl border border-border bg-card p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge variant="secondary">{item.sumber_atau_sie}</Badge>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {formatRupiah(subtotal)}
                      </span>
                      {bisaEdit ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => hapusItem(item.id)}
                          aria-label="Hapus item pemasukan"
                          className="min-h-11 min-w-11 text-destructive"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      ) : null}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                    <div className="space-y-1 sm:col-span-2">
                      <Label htmlFor={`rab-ket-${item.id}`} className="text-xs">
                        Keterangan
                      </Label>
                      <Input
                        id={`rab-ket-${item.id}`}
                        disabled={!bisaEdit}
                        value={item.keterangan}
                        onChange={(e) =>
                          ubahItem(item.id, { keterangan: e.target.value })
                        }
                        placeholder="Keterangan sumber dana"
                        className="min-h-11"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <Label htmlFor={`rab-jml-${item.id}`} className="text-xs">
                          Jumlah
                        </Label>
                        <Input
                          id={`rab-jml-${item.id}`}
                          type="number"
                          min={0}
                          disabled={!bisaEdit}
                          value={item.jumlah}
                          onChange={(e) =>
                            ubahItem(item.id, {
                              jumlah: Number.isFinite(e.target.valueAsNumber)
                                ? Math.max(0, Math.trunc(e.target.valueAsNumber))
                                : 0,
                            })
                          }
                          className="min-h-11"
                        />
                      </div>
                      <div className="space-y-1">
                        <Label htmlFor={`rab-sat-${item.id}`} className="text-xs">
                          Satuan
                        </Label>
                        <Input
                          id={`rab-sat-${item.id}`}
                          disabled={!bisaEdit}
                          value={item.satuan}
                          onChange={(e) =>
                            ubahItem(item.id, { satuan: e.target.value })
                          }
                          className="min-h-11"
                        />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`rab-hrg-${item.id}`} className="text-xs">
                        Harga (Rp bulat)
                      </Label>
                      <Input
                        id={`rab-hrg-${item.id}`}
                        type="number"
                        min={0}
                        step={100}
                        disabled={!bisaEdit}
                        value={item.harga}
                        onChange={(e) =>
                          ubahItem(item.id, {
                            harga: Number.isFinite(e.target.valueAsNumber)
                              ? Math.max(0, Math.trunc(e.target.valueAsNumber))
                              : 0,
                          })
                        }
                        className="min-h-11"
                      />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Bagian B: Pengeluaran per Sie */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              B. Pengeluaran per Sie
            </h3>
            <p className="text-xs text-muted-foreground">
              Catat rencana pengeluaran per sie dan kelompok kegiatan.
            </p>
          </div>
          {bisaEdit ? (
            <div className="flex flex-wrap gap-1.5">
              {CONTOH_SIE_PENGELUARAN.map((sie) => (
                <Button
                  key={sie}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => tambahPengeluaran(sie)}
                  className="min-h-11 gap-1 text-xs"
                >
                  <Plus className="size-3.5" aria-hidden="true" />
                  {sie}
                </Button>
              ))}
            </div>
          ) : null}
        </div>

        {pengeluaran.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
            Belum ada item pengeluaran. Pilih sie di atas untuk menambahkan.
          </p>
        ) : (
          <ul className="space-y-3">
            {pengeluaran.map((item) => {
              const subtotal = hitungTotalItemRab(item.jumlah, item.harga);
              return (
                <li
                  key={item.id}
                  className="space-y-3 rounded-xl border border-border bg-card p-3.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">{item.sumber_atau_sie}</Badge>
                      {item.kelompok ? (
                        <Badge variant="outline">{item.kelompok}</Badge>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-foreground">
                        {formatRupiah(subtotal)}
                      </span>
                      {bisaEdit ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => hapusItem(item.id)}
                          aria-label="Hapus item pengeluaran"
                          className="min-h-11 min-w-11 text-destructive"
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      ) : null}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-6">
                    <div className="space-y-1 sm:col-span-2">
                      <Label htmlFor={`rab-kel-${item.id}`} className="text-xs">
                        Kelompok Kegiatan
                      </Label>
                      <Input
                        id={`rab-kel-${item.id}`}
                        disabled={!bisaEdit}
                        value={item.kelompok ?? ""}
                        onChange={(e) =>
                          ubahItem(item.id, { kelompok: e.target.value })
                        }
                        placeholder="Contoh: Konsumsi Hari H"
                        className="min-h-11"
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label htmlFor={`rab-ket2-${item.id}`} className="text-xs">
                        Keterangan Item
                      </Label>
                      <Input
                        id={`rab-ket2-${item.id}`}
                        disabled={!bisaEdit}
                        value={item.keterangan}
                        onChange={(e) =>
                          ubahItem(item.id, { keterangan: e.target.value })
                        }
                        placeholder="Contoh: Snack peserta & panitia"
                        className="min-h-11"
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label htmlFor={`rab-tgl-${item.id}`} className="text-xs">
                        Tanggal (Opsional)
                      </Label>
                      <Input
                        id={`rab-tgl-${item.id}`}
                        type="date"
                        disabled={!bisaEdit}
                        value={item.tanggal ?? ""}
                        onChange={(e) =>
                          ubahItem(item.id, {
                            tanggal: e.target.value || null,
                          })
                        }
                        className="min-h-11"
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label htmlFor={`rab-jml2-${item.id}`} className="text-xs">
                        Jumlah
                      </Label>
                      <Input
                        id={`rab-jml2-${item.id}`}
                        type="number"
                        min={0}
                        disabled={!bisaEdit}
                        value={item.jumlah}
                        onChange={(e) =>
                          ubahItem(item.id, {
                            jumlah: Number.isFinite(e.target.valueAsNumber)
                              ? Math.max(0, Math.trunc(e.target.valueAsNumber))
                              : 0,
                          })
                        }
                        className="min-h-11"
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label htmlFor={`rab-sat2-${item.id}`} className="text-xs">
                        Satuan
                      </Label>
                      <Input
                        id={`rab-sat2-${item.id}`}
                        disabled={!bisaEdit}
                        value={item.satuan}
                        onChange={(e) =>
                          ubahItem(item.id, { satuan: e.target.value })
                        }
                        className="min-h-11"
                      />
                    </div>
                    <div className="space-y-1 sm:col-span-2">
                      <Label htmlFor={`rab-hrg2-${item.id}`} className="text-xs">
                        Biaya Satuan (Rp bulat)
                      </Label>
                      <Input
                        id={`rab-hrg2-${item.id}`}
                        type="number"
                        min={0}
                        step={100}
                        disabled={!bisaEdit}
                        value={item.harga}
                        onChange={(e) =>
                          ubahItem(item.id, {
                            harga: Number.isFinite(e.target.valueAsNumber)
                              ? Math.max(0, Math.trunc(e.target.valueAsNumber))
                              : 0,
                          })
                        }
                        className="min-h-11"
                      />
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
