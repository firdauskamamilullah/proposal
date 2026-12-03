"use client";

import { AlertTriangle, CalendarClock, Plus, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  cariPeringatanTanggalPersiapan,
  susunLinimasaOtomatis,
  TEMPLATE_PERSIAPAN,
} from "@/lib/data/wizard-m5-helpers";
import { formatTanggalIndonesia } from "@/lib/format/indonesia";
import type { Jadwal, Panitia } from "@/lib/types/database";

export interface BarisPersiapan {
  id: string;
  tanggal: string;
  acara: string;
  keterangan: string;
}

export interface BarisRundown {
  id: string;
  tanggal: string;
  jam_mulai: string;
  jam_selesai: string;
  acara: string;
  pj_panitia_id: string | null;
  pj_manual: string | null;
}

interface Tahap7Props {
  kegiatanId: string;
  persiapan: BarisPersiapan[];
  rundown: BarisRundown[];
  jadwalPelaksanaan: Pick<
    Jadwal,
    "id" | "tanggal" | "jam_mulai" | "jam_selesai" | "tempat"
  >[];
  panitia: Panitia[];
  bisaEdit: boolean;
  onUbah: (baru: { persiapan: BarisPersiapan[]; rundown: BarisRundown[] }) => void;
}

function buatIdJadwal(): string {
  return `jdl-${crypto.randomUUID()}`;
}

export function Tahap7Acara({
  kegiatanId,
  persiapan,
  rundown,
  jadwalPelaksanaan,
  panitia,
  bisaEdit,
  onUbah,
}: Tahap7Props) {
  const tanggalTersedia = Array.from(
    new Set(jadwalPelaksanaan.map((j) => j.tanggal).filter(Boolean)),
  ).sort();

  const panitiaBagianB = panitia.filter(
    (p) => p.kelompok === "inti" || p.kelompok === "sie",
  );

  const peringatanPersiapan = cariPeringatanTanggalPersiapan(
    persiapan,
    jadwalPelaksanaan,
  );

  const gabunganJadwal: Jadwal[] = [
    ...persiapan.map((p) => ({
      id: p.id,
      kegiatan_id: kegiatanId,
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
    ...jadwalPelaksanaan.map((j) => ({
      id: j.id,
      kegiatan_id: kegiatanId,
      jenis: "pelaksanaan" as const,
      tanggal: j.tanggal,
      jam_mulai: j.jam_mulai,
      jam_selesai: j.jam_selesai,
      tempat: j.tempat,
      acara: "Hari H Pelaksanaan",
      keterangan: null,
      pj_panitia_id: null,
      pj_manual: null,
    })),
    ...rundown.map((r) => ({
      id: r.id,
      kegiatan_id: kegiatanId,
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
  ];

  const linimasa = susunLinimasaOtomatis(gabunganJadwal);

  const tambahPersiapan = (acara = "", keterangan = "") => {
    const tanggalDefault = tanggalTersedia[0] ?? "2026-10-01";
    onUbah({
      persiapan: [
        ...persiapan,
        { id: buatIdJadwal(), tanggal: tanggalDefault, acara, keterangan },
      ],
      rundown,
    });
  };

  const tambahRundown = () => {
    const tanggalDefault = tanggalTersedia[0] ?? "2026-10-05";
    onUbah({
      persiapan,
      rundown: [
        ...rundown,
        {
          id: buatIdJadwal(),
          tanggal: tanggalDefault,
          jam_mulai: "08:00",
          jam_selesai: "09:00",
          acara: "",
          pj_panitia_id: null,
          pj_manual: null,
        },
      ],
    });
  };

  return (
    <div className="space-y-6">
      {/* Bagian A: Persiapan */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              A. Persiapan (Sebelum &amp; Pasca Hari H)
            </h3>
            <p className="text-xs text-muted-foreground">
              Gunakan tombol templat untuk menambahkan agenda persiapan standar dengan cepat.
            </p>
          </div>
          {bisaEdit ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => tambahPersiapan()}
              className="min-h-11 gap-1.5 text-xs"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Tambah Persiapan
            </Button>
          ) : null}
        </div>

        {bisaEdit ? (
          <div className="flex flex-wrap gap-1.5">
            {TEMPLATE_PERSIAPAN.map((tpl) => (
              <button
                key={tpl.acara}
                type="button"
                onClick={() => tambahPersiapan(tpl.acara, tpl.keterangan)}
                className="min-h-11 rounded-full border border-border bg-muted/40 px-3 text-xs font-medium text-foreground transition-colors hover:bg-accent"
              >
                + {tpl.acara}
              </button>
            ))}
          </div>
        ) : null}

        {peringatanPersiapan.length > 0 ? (
          <div
            role="status"
            className="flex items-start gap-2.5 rounded-xl border p-3 text-xs"
            style={{
              backgroundColor: "var(--status-revisi-bg)",
              color: "var(--status-revisi-fg)",
              borderColor: "currentColor",
            }}
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              Peringatan: tanggal persiapan berikut melewati tanggal hari H (
              <strong>{peringatanPersiapan.join(", ")}</strong>). Periksa kembali
              kecuali untuk Evaluasi atau LPJ.
            </span>
          </div>
        ) : null}

        {persiapan.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
            Belum ada agenda persiapan. Klik templat di atas untuk menambahkan.
          </p>
        ) : (
          <ul className="space-y-3">
            {persiapan.map((p) => (
              <li
                key={p.id}
                className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-card p-3.5 sm:grid-cols-12 sm:items-end"
              >
                <div className="space-y-1 sm:col-span-3">
                  <Label htmlFor={`t7-ptgl-${p.id}`} className="text-xs">
                    Tanggal
                  </Label>
                  <Input
                    id={`t7-ptgl-${p.id}`}
                    type="date"
                    disabled={!bisaEdit}
                    value={p.tanggal}
                    onChange={(e) =>
                      onUbah({
                        persiapan: persiapan.map((x) =>
                          x.id === p.id ? { ...x, tanggal: e.target.value } : x,
                        ),
                        rundown,
                      })
                    }
                    className="min-h-11"
                  />
                </div>
                <div className="space-y-1 sm:col-span-4">
                  <Label htmlFor={`t7-paca-${p.id}`} className="text-xs">
                    Kegiatan Persiapan
                  </Label>
                  <Input
                    id={`t7-paca-${p.id}`}
                    disabled={!bisaEdit}
                    value={p.acara}
                    onChange={(e) =>
                      onUbah({
                        persiapan: persiapan.map((x) =>
                          x.id === p.id ? { ...x, acara: e.target.value } : x,
                        ),
                        rundown,
                      })
                    }
                    className="min-h-11"
                  />
                </div>
                <div className="space-y-1 sm:col-span-4">
                  <Label htmlFor={`t7-pket-${p.id}`} className="text-xs">
                    Keterangan
                  </Label>
                  <Input
                    id={`t7-pket-${p.id}`}
                    disabled={!bisaEdit}
                    value={p.keterangan}
                    onChange={(e) =>
                      onUbah({
                        persiapan: persiapan.map((x) =>
                          x.id === p.id ? { ...x, keterangan: e.target.value } : x,
                        ),
                        rundown,
                      })
                    }
                    className="min-h-11"
                  />
                </div>
                {bisaEdit ? (
                  <div className="flex justify-end sm:col-span-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() =>
                        onUbah({
                          persiapan: persiapan.filter((x) => x.id !== p.id),
                          rundown,
                        })
                      }
                      aria-label="Hapus persiapan"
                      className="min-h-11 min-w-11 text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Bagian B: Rundown Hari H */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              B. Rundown Hari H
            </h3>
            <p className="text-xs text-muted-foreground">
              Tanggal dipilih dari jadwal Tahap 4. Penanggung jawab dapat dipilih dari
              panitia atau diketik manual.
            </p>
          </div>
          {bisaEdit ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={tambahRundown}
              className="min-h-11 gap-1.5 text-xs"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Tambah Rundown
            </Button>
          ) : null}
        </div>

        {rundown.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
            Belum ada susunan acara hari H. Tambahkan minimal 1 baris rundown.
          </p>
        ) : (
          <ul className="space-y-3">
            {rundown.map((r) => (
              <li
                key={r.id}
                className="space-y-3 rounded-xl border border-border bg-card p-3.5"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                  <div className="space-y-1">
                    <Label htmlFor={`t7-rtgl-${r.id}`} className="text-xs">
                      Tanggal (dari Tahap 4)
                    </Label>
                    {tanggalTersedia.length > 0 ? (
                      <select
                        id={`t7-rtgl-${r.id}`}
                        disabled={!bisaEdit}
                        value={r.tanggal}
                        onChange={(e) =>
                          onUbah({
                            persiapan,
                            rundown: rundown.map((x) =>
                              x.id === r.id ? { ...x, tanggal: e.target.value } : x,
                            ),
                          })
                        }
                        className="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                      >
                        {tanggalTersedia.map((tgl) => (
                          <option key={tgl} value={tgl}>
                            {tgl}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <Input
                        id={`t7-rtgl-${r.id}`}
                        type="date"
                        disabled={!bisaEdit}
                        value={r.tanggal}
                        onChange={(e) =>
                          onUbah({
                            persiapan,
                            rundown: rundown.map((x) =>
                              x.id === r.id ? { ...x, tanggal: e.target.value } : x,
                            ),
                          })
                        }
                        className="min-h-11"
                      />
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor={`t7-rmulai-${r.id}`} className="text-xs">
                      Jam Mulai
                    </Label>
                    <Input
                      id={`t7-rmulai-${r.id}`}
                      type="time"
                      disabled={!bisaEdit}
                      value={r.jam_mulai}
                      onChange={(e) =>
                        onUbah({
                          persiapan,
                          rundown: rundown.map((x) =>
                            x.id === r.id ? { ...x, jam_mulai: e.target.value } : x,
                          ),
                        })
                      }
                      className="min-h-11"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor={`t7-rselesai-${r.id}`} className="text-xs">
                      Jam Selesai
                    </Label>
                    <Input
                      id={`t7-rselesai-${r.id}`}
                      type="time"
                      disabled={!bisaEdit}
                      value={r.jam_selesai}
                      onChange={(e) =>
                        onUbah({
                          persiapan,
                          rundown: rundown.map((x) =>
                            x.id === r.id ? { ...x, jam_selesai: e.target.value } : x,
                          ),
                        })
                      }
                      className="min-h-11"
                    />
                  </div>

                  <div className="flex items-end justify-end">
                    {bisaEdit ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          onUbah({
                            persiapan,
                            rundown: rundown.filter((x) => x.id !== r.id),
                          })
                        }
                        className="min-h-11 gap-1.5 text-xs text-destructive"
                      >
                        <Trash2 className="size-4" />
                        Hapus
                      </Button>
                    ) : null}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="space-y-1 sm:col-span-1">
                    <Label htmlFor={`t7-raca-${r.id}`} className="text-xs">
                      Nama Acara
                    </Label>
                    <Input
                      id={`t7-raca-${r.id}`}
                      disabled={!bisaEdit}
                      value={r.acara}
                      onChange={(e) =>
                        onUbah({
                          persiapan,
                          rundown: rundown.map((x) =>
                            x.id === r.id ? { ...x, acara: e.target.value } : x,
                          ),
                        })
                      }
                      placeholder="Contoh: Pembukaan & Sambutan"
                      className="min-h-11"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor={`t7-rpj-${r.id}`} className="text-xs">
                      PJ (dari Panitia)
                    </Label>
                    <select
                      id={`t7-rpj-${r.id}`}
                      disabled={!bisaEdit}
                      value={r.pj_panitia_id ?? ""}
                      onChange={(e) =>
                        onUbah({
                          persiapan,
                          rundown: rundown.map((x) =>
                            x.id === r.id
                              ? {
                                  ...x,
                                  pj_panitia_id: e.target.value || null,
                                  pj_manual: e.target.value ? null : x.pj_manual,
                                }
                              : x,
                          ),
                        })
                      }
                      className="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                    >
                      <option value="">-- Pilih / Ketik Manual --</option>
                      {panitiaBagianB.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.nama} ({p.jabatan})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor={`t7-rpjman-${r.id}`} className="text-xs">
                      Atau PJ Manual (Non-Panitia)
                    </Label>
                    <Input
                      id={`t7-rpjman-${r.id}`}
                      disabled={!bisaEdit || Boolean(r.pj_panitia_id)}
                      value={r.pj_manual ?? ""}
                      onChange={(e) =>
                        onUbah({
                          persiapan,
                          rundown: rundown.map((x) =>
                            x.id === r.id
                              ? { ...x, pj_manual: e.target.value || null }
                              : x,
                          ),
                        })
                      }
                      placeholder="Nama PJ manual"
                      className="min-h-11"
                    />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Pratinjau Linimasa Otomatis (Lampiran 1) */}
      <section className="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
        <div className="flex items-center gap-2">
          <CalendarClock className="size-4 text-primary" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-foreground">
            Linimasa Otomatis (Lampiran 1)
          </h3>
        </div>
        {linimasa.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Linimasa tersusun otomatis setelah jadwal diisi.
          </p>
        ) : (
          <ol className="space-y-2">
            {linimasa.map((item) => (
              <li
                key={`${item.sumber}-${item.id}`}
                className="flex flex-col gap-1 rounded-lg border border-border bg-card px-3 py-2 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-0.5">
                  <span className="font-semibold text-foreground">
                    {item.judul || "(Belum diberi judul)"}
                  </span>
                  {item.keterangan ? (
                    <span className="block text-muted-foreground">
                      {item.keterangan}
                    </span>
                  ) : null}
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Badge variant="outline">
                    {formatTanggalIndonesia(new Date(`${item.tanggal}T12:00:00+07:00`))}
                  </Badge>
                  {item.jamMulai ? (
                    <span className="text-muted-foreground">
                      {item.jamMulai}
                      {item.jamSelesai ? ` - ${item.jamSelesai}` : ""}
                    </span>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
