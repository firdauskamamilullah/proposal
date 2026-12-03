"use client";

import { ExternalLink, FileText, Trash2, Upload } from "lucide-react";
import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ItemLinimasa } from "@/lib/data/wizard-m5-helpers";
import { formatTanggalIndonesia } from "@/lib/format/indonesia";
import type { JenisLampiran, Lampiran } from "@/lib/types/database";
import { berkasUnggahanSkema } from "@/lib/validators/skema";

interface Tahap8Props {
  kegiatanId: string;
  lampiran: Lampiran[];
  linimasa: ItemLinimasa[];
  bisaEdit: boolean;
  onUbah: (baru: Lampiran[]) => void;
}

const SLOT_LAMPIRAN: {
  jenis: JenisLampiran;
  judul: string;
  deskripsi: string;
  placeholderLabel: string;
}[] = [
  {
    jenis: "cv_pemateri",
    judul: "Lampiran 2 · CV Pemateri",
    deskripsi: "Satu berkas per pemateri (bisa ditambah lebih dari satu). Format JPG, PNG, atau PDF maks. 5 MB.",
    placeholderLabel: "Contoh: CV Pemateri 1 - Budi Santoso",
  },
  {
    jenis: "flyer",
    judul: "Lampiran 3a · Draft Flyer",
    deskripsi: "Unggah desain awal flyer kegiatan (JPG, PNG, atau PDF maks. 5 MB).",
    placeholderLabel: "Contoh: Draft Flyer Utama",
  },
  {
    jenis: "banner",
    judul: "Lampiran 3b · Draft Banner",
    deskripsi: "Unggah desain awal spanduk/banner kegiatan (JPG, PNG, atau PDF maks. 5 MB).",
    placeholderLabel: "Contoh: Draft Banner Panggung",
  },
  {
    jenis: "sertifikat",
    judul: "Lampiran 3c · Draft Sertifikat",
    deskripsi: "Unggah desain awal sertifikat panitia/peserta (JPG, PNG, atau PDF maks. 5 MB).",
    placeholderLabel: "Contoh: Draft Sertifikat Peserta",
  },
];

function adalahGambar(filePath: string): boolean {
  const lower = filePath.toLowerCase();
  return lower.endsWith(".jpg") || lower.endsWith(".jpeg") || lower.endsWith(".png");
}

export function Tahap8Lampiran({
  kegiatanId,
  lampiran,
  linimasa,
  bisaEdit,
  onUbah,
}: Tahap8Props) {
  const [labelPerJenis, setLabelPerJenis] = useState<Record<JenisLampiran, string>>({
    cv_pemateri: "",
    flyer: "",
    banner: "",
    sertifikat: "",
  });
  const [sedangUnggah, setSedangUnggah] = useState<JenisLampiran | null>(null);
  const [galat, setGalat] = useState<string | null>(null);

  const unggahBerkas = async (jenis: JenisLampiran, file: File | null) => {
    if (!file) return;
    setGalat(null);

    const cek = berkasUnggahanSkema.safeParse({
      nama: file.name,
      tipeMime: file.type,
      ukuranByte: file.size,
    });
    if (!cek.success) {
      setGalat(cek.error.issues[0]?.message ?? "Berkas tidak valid.");
      return;
    }

    setSedangUnggah(jenis);
    try {
      const fd = new FormData();
      fd.set("jenis", jenis);
      fd.set("label", labelPerJenis[jenis].trim() || file.name);
      fd.set("berkas", file);

      const res = await fetch(`/api/proker/${kegiatanId}/lampiran`, {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as {
        lampiran?: Lampiran;
        error?: string;
      };

      if (!res.ok || !json.lampiran) {
        setGalat(json.error ?? "Gagal mengunggah berkas.");
        return;
      }

      onUbah([...lampiran, json.lampiran]);
      setLabelPerJenis((prev) => ({ ...prev, [jenis]: "" }));
    } catch {
      setGalat("Koneksi gagal saat mengunggah berkas.");
    } finally {
      setSedangUnggah(null);
    }
  };

  const hapusLampiran = async (lampiranId: string) => {
    setGalat(null);
    try {
      const res = await fetch(
        `/api/proker/${kegiatanId}/lampiran/${lampiranId}`,
        { method: "DELETE" },
      );
      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        setGalat(json.error ?? "Gagal menghapus lampiran.");
        return;
      }
      onUbah(lampiran.filter((l) => l.id !== lampiranId));
    } catch {
      setGalat("Gagal menghapus lampiran.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Lampiran 1: Linimasa Otomatis */}
      <section className="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Lampiran 1 · Linimasa Kegiatan
            </h3>
            <p className="text-xs text-muted-foreground">
              Terisi otomatis dari jadwal Tahap 4 dan Susunan Acara Tahap 7.
            </p>
          </div>
          <Badge variant="secondary">Otomatis</Badge>
        </div>

        {linimasa.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Belum ada jadwal di Tahap 4 atau Tahap 7.
          </p>
        ) : (
          <ol className="space-y-1.5 text-xs">
            {linimasa.map((item, idx) => (
              <li
                key={`${item.sumber}-${item.id}`}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-3 py-2"
              >
                <span className="font-medium text-foreground">
                  {idx + 1}. {item.judul}
                </span>
                <span className="text-muted-foreground">
                  {formatTanggalIndonesia(new Date(`${item.tanggal}T12:00:00+07:00`))}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      {galat ? (
        <p
          role="alert"
          className="rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
        >
          {galat}
        </p>
      ) : null}

      {/* Lampiran 2 & 3 */}
      <div className="space-y-5">
        {SLOT_LAMPIRAN.map((slot) => {
          const daftarSlot = lampiran.filter((l) => l.jenis === slot.jenis);
          const inputId = `lamp-${slot.jenis}`;

          return (
            <section
              key={slot.jenis}
              className="space-y-3 rounded-xl border border-border bg-card p-4"
            >
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  {slot.judul}
                </h3>
                <p className="text-xs text-muted-foreground">{slot.deskripsi}</p>
              </div>

              {daftarSlot.length > 0 ? (
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {daftarSlot.map((item) => {
                    const urlBerkas = `/api/proker/${kegiatanId}/lampiran/${item.id}`;
                    const gambar = adalahGambar(item.file_path);

                    return (
                      <li
                        key={item.id}
                        className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-muted/20 p-3"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-xs font-semibold text-foreground">
                              {item.label}
                            </span>
                            {bisaEdit ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                onClick={() => void hapusLampiran(item.id)}
                                aria-label={`Hapus ${item.label}`}
                                className="min-h-11 min-w-11 shrink-0 text-destructive"
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            ) : null}
                          </div>

                          {gambar ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={urlBerkas}
                              alt={item.label}
                              className="max-h-40 w-full rounded-md border border-border object-contain bg-background"
                            />
                          ) : (
                            <div className="flex items-center gap-2 rounded-md border border-border bg-background px-3 py-2 text-xs text-muted-foreground">
                              <FileText className="size-4 shrink-0 text-primary" />
                              <span className="truncate">Dokumen PDF</span>
                            </div>
                          )}
                        </div>

                        <a
                          href={urlBerkas}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-primary hover:underline"
                        >
                          <ExternalLink className="size-3.5" />
                          Buka berkas
                        </a>
                      </li>
                    );
                  })}
                </ul>
              ) : null}

              {bisaEdit ? (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 sm:items-end">
                  <div className="space-y-1 sm:col-span-2">
                    <Label htmlFor={`${inputId}-label`} className="text-xs">
                      Label Berkas (Opsional)
                    </Label>
                    <Input
                      id={`${inputId}-label`}
                      value={labelPerJenis[slot.jenis]}
                      onChange={(e) =>
                        setLabelPerJenis((prev) => ({
                          ...prev,
                          [slot.jenis]: e.target.value,
                        }))
                      }
                      placeholder={slot.placeholderLabel}
                      className="min-h-11"
                    />
                  </div>
                  <div>
                    <Label
                      htmlFor={inputId}
                      className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-input bg-background px-3 text-xs font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      <Upload className="size-4" aria-hidden="true" />
                      {sedangUnggah === slot.jenis
                        ? "Mengunggah..."
                        : "Pilih Berkas"}
                    </Label>
                    <input
                      id={inputId}
                      type="file"
                      accept="image/jpeg,image/png,application/pdf"
                      disabled={sedangUnggah !== null}
                      onChange={(e) => {
                        const f = e.target.files?.[0] ?? null;
                        void unggahBerkas(slot.jenis, f);
                        e.target.value = "";
                      }}
                      className="sr-only"
                    />
                  </div>
                </div>
              ) : null}
            </section>
          );
        })}
      </div>
    </div>
  );
}
