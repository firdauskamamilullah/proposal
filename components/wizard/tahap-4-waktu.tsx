"use client";

import { CalendarDays, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatTanggalIndonesia } from "@/lib/format/indonesia";

export interface BarisPelaksanaan {
  id: string;
  tanggal: string;
  jam_mulai: string;
  jam_selesai: string;
  tempat: string;
}

interface Tahap4Props {
  jadwal: BarisPelaksanaan[];
  bisaEdit: boolean;
  galat?: string;
  onUbah: (baru: BarisPelaksanaan[]) => void;
}

function namaHariTanggal(tanggalIso: string): string {
  if (!tanggalIso) return "Pilih tanggal";
  const d = new Date(`${tanggalIso}T12:00:00+07:00`);
  if (Number.isNaN(d.getTime())) return "Tanggal tidak valid";
  return formatTanggalIndonesia(d);
}

export function Tahap4Waktu({
  jadwal,
  bisaEdit,
  galat,
  onUbah,
}: Tahap4Props) {
  const ubahBaris = (
    idx: number,
    patch: Partial<BarisPelaksanaan>,
  ) => {
    const next = jadwal.map((row, i) =>
      i === idx ? { ...row, ...patch } : row,
    );
    onUbah(next);
  };

  const tambahBaris = () => {
    onUbah([
      ...jadwal,
      {
        id: `baru-${Date.now()}`,
        tanggal: "2026-10-05",
        jam_mulai: "08:00",
        jam_selesai: "12:00",
        tempat: "",
      },
    ]);
  };

  const hapusBaris = (idx: number) => {
    if (jadwal.length <= 1) return;
    onUbah(jadwal.filter((_, i) => i !== idx));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-foreground">
            Jadwal &amp; Tempat Pelaksanaan
          </h3>
          <p className="text-xs text-muted-foreground">
            Hari tampil otomatis dari tanggal. Tempat boleh berupa alamat lokasi,
            tautan Zoom, atau tautan pengumpulan karya. Minimal 1 baris.
          </p>
        </div>

        {bisaEdit ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={tambahBaris}
            className="min-h-11 gap-1.5 text-xs"
          >
            <Plus className="size-4" aria-hidden="true" />
            Tambah Waktu
          </Button>
        ) : null}
      </div>

      {galat ? <p className="text-xs text-destructive">{galat}</p> : null}

      <ul className="space-y-4">
        {jadwal.map((baris, idx) => (
          <li
            key={baris.id}
            className="space-y-3 rounded-xl border border-border bg-card p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary">Sesi #{idx + 1}</Badge>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
                  <CalendarDays className="size-3.5" aria-hidden="true" />
                  {namaHariTanggal(baris.tanggal)}
                </span>
              </div>

              {bisaEdit ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={jadwal.length <= 1}
                  onClick={() => hapusBaris(idx)}
                  aria-label={`Hapus sesi ${idx + 1}`}
                  className="min-h-11 gap-1.5 text-xs text-destructive"
                >
                  <Trash2 className="size-4" aria-hidden="true" />
                  Hapus
                </Button>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor={`t4-tgl-${baris.id}`} className="text-xs">
                  Tanggal
                </Label>
                <Input
                  id={`t4-tgl-${baris.id}`}
                  type="date"
                  disabled={!bisaEdit}
                  value={baris.tanggal}
                  onChange={(e) =>
                    ubahBaris(idx, { tanggal: e.target.value })
                  }
                  className="min-h-11"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`t4-mulai-${baris.id}`} className="text-xs">
                  Jam Mulai
                </Label>
                <Input
                  id={`t4-mulai-${baris.id}`}
                  type="time"
                  disabled={!bisaEdit}
                  value={baris.jam_mulai}
                  onChange={(e) =>
                    ubahBaris(idx, { jam_mulai: e.target.value })
                  }
                  className="min-h-11"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor={`t4-selesai-${baris.id}`} className="text-xs">
                  Jam Selesai
                </Label>
                <Input
                  id={`t4-selesai-${baris.id}`}
                  type="time"
                  disabled={!bisaEdit}
                  value={baris.jam_selesai}
                  onChange={(e) =>
                    ubahBaris(idx, { jam_selesai: e.target.value })
                  }
                  className="min-h-11"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`t4-tempat-${baris.id}`} className="text-xs">
                Tempat / Tautan
              </Label>
              <Input
                id={`t4-tempat-${baris.id}`}
                disabled={!bisaEdit}
                value={baris.tempat}
                onChange={(e) => ubahBaris(idx, { tempat: e.target.value })}
                placeholder="Contoh: Aula Gedung B / https://zoom.us/j/..."
                className="min-h-11"
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
