"use client";

import {
  ArrowDown,
  ArrowUp,
  Bold,
  Italic,
  Pilcrow,
  Plus,
  Trash2,
} from "lucide-react";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { hitungKataTeks } from "@/lib/data/wizard-helpers";

export interface StateTahap3 {
  latar_belakang: string;
  tujuan: string[];
  sasaran: string;
  target_peserta: number;
}

interface Tahap3Props {
  nilai: StateTahap3;
  bisaEdit: boolean;
  galat: Partial<Record<keyof StateTahap3, string>>;
  onUbah: (baru: StateTahap3) => void;
}

export function Tahap3Narasi({
  nilai,
  bisaEdit,
  galat,
  onUbah,
}: Tahap3Props) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const jumlahKata = hitungKataTeks(nilai.latar_belakang);

  const sisipkanFormat = (pembuka: string, penutup: string, contoh: string) => {
    const el = textareaRef.current;
    if (!el || !bisaEdit) return;
    const start = el.selectionStart ?? nilai.latar_belakang.length;
    const end = el.selectionEnd ?? start;
    const terpilih = nilai.latar_belakang.slice(start, end) || contoh;
    const baru =
      nilai.latar_belakang.slice(0, start) +
      pembuka +
      terpilih +
      penutup +
      nilai.latar_belakang.slice(end);
    onUbah({ ...nilai, latar_belakang: baru });
    window.requestAnimationFrame(() => {
      el.focus();
      const posisi = start + pembuka.length + terpilih.length + penutup.length;
      el.setSelectionRange(posisi, posisi);
    });
  };

  const ubahTujuan = (idx: number, teks: string) => {
    const daftar = [...nilai.tujuan];
    daftar[idx] = teks;
    onUbah({ ...nilai, tujuan: daftar });
  };

  const tambahTujuan = () => {
    onUbah({ ...nilai, tujuan: [...nilai.tujuan, ""] });
  };

  const hapusTujuan = (idx: number) => {
    const daftar = nilai.tujuan.filter((_, i) => i !== idx);
    onUbah({ ...nilai, tujuan: daftar.length ? daftar : [""] });
  };

  const geserTujuan = (idx: number, arah: -1 | 1) => {
    const target = idx + arah;
    if (target < 0 || target >= nilai.tujuan.length) return;
    const daftar = [...nilai.tujuan];
    const sementara = daftar[idx]!;
    daftar[idx] = daftar[target]!;
    daftar[target] = sementara;
    onUbah({ ...nilai, tujuan: daftar });
  };

  return (
    <div className="space-y-6">
      {/* Latar Belakang */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Label htmlFor="t3-latar">Latar Belakang Kegiatan</Label>
          <span className="text-xs font-medium text-muted-foreground">
            {jumlahKata} kata
          </span>
        </div>

        {bisaEdit ? (
          <div className="flex flex-wrap gap-1.5 rounded-t-lg border border-b-0 border-input bg-muted/40 p-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => sisipkanFormat("\n\n", "", "Paragraf baru...")}
              className="min-h-11 gap-1.5 px-2.5 text-xs"
            >
              <Pilcrow className="size-3.5" aria-hidden="true" />
              Paragraf
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => sisipkanFormat("**", "**", "teks tebal")}
              className="min-h-11 gap-1.5 px-2.5 text-xs"
            >
              <Bold className="size-3.5" aria-hidden="true" />
              Tebal
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => sisipkanFormat("*", "*", "teks miring")}
              className="min-h-11 gap-1.5 px-2.5 text-xs"
            >
              <Italic className="size-3.5" aria-hidden="true" />
              Miring
            </Button>
          </div>
        ) : null}

        <textarea
          ref={textareaRef}
          id="t3-latar"
          rows={6}
          disabled={!bisaEdit}
          value={nilai.latar_belakang}
          onChange={(e) => onUbah({ ...nilai, latar_belakang: e.target.value })}
          placeholder="Jelaskan urgensi dan latar belakang diadakannya kegiatan ini..."
          aria-invalid={Boolean(galat.latar_belakang)}
          className={`w-full border border-input bg-background px-3 py-2.5 text-sm leading-relaxed text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60 ${
            bisaEdit ? "rounded-b-lg" : "rounded-lg"
          }`}
        />
        {galat.latar_belakang ? (
          <p className="text-xs text-destructive">{galat.latar_belakang}</p>
        ) : null}
      </div>

      {/* Daftar Tujuan */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <Label>Tujuan Kegiatan</Label>
          {bisaEdit ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={tambahTujuan}
              className="min-h-11 gap-1.5 text-xs"
            >
              <Plus className="size-3.5" aria-hidden="true" />
              Tambah Poin
            </Button>
          ) : null}
        </div>

        <ul className="space-y-2">
          {nilai.tujuan.map((poin, idx) => (
            <li key={idx} className="flex items-center gap-2">
              <span className="w-6 shrink-0 text-center text-xs font-semibold text-muted-foreground">
                {idx + 1}.
              </span>
              <Input
                disabled={!bisaEdit}
                value={poin}
                onChange={(e) => ubahTujuan(idx, e.target.value)}
                placeholder={`Tujuan ke-${idx + 1}`}
                aria-label={`Tujuan ke-${idx + 1}`}
                className="min-h-11 flex-1"
              />
              {bisaEdit ? (
                <div className="flex shrink-0 gap-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={idx === 0}
                    onClick={() => geserTujuan(idx, -1)}
                    aria-label="Geser ke atas"
                    className="min-h-11 min-w-11"
                  >
                    <ArrowUp className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={idx === nilai.tujuan.length - 1}
                    onClick={() => geserTujuan(idx, 1)}
                    aria-label="Geser ke bawah"
                    className="min-h-11 min-w-11"
                  >
                    <ArrowDown className="size-4" />
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    disabled={nilai.tujuan.length <= 1}
                    onClick={() => hapusTujuan(idx)}
                    aria-label="Hapus poin tujuan"
                    className="min-h-11 min-w-11 text-destructive"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
        {galat.tujuan ? (
          <p className="text-xs text-destructive">{galat.tujuan}</p>
        ) : null}
      </div>

      {/* Sasaran */}
      <div className="space-y-1.5">
        <Label htmlFor="t3-sasaran">Sasaran Kegiatan</Label>
        <textarea
          id="t3-sasaran"
          rows={3}
          disabled={!bisaEdit}
          value={nilai.sasaran}
          onChange={(e) => onUbah({ ...nilai, sasaran: e.target.value })}
          placeholder="Contoh: Mahasiswa program studi Teknik Komputer & Bisnis dan siswa SMA/SMK mitra."
          aria-invalid={Boolean(galat.sasaran)}
          className="w-full rounded-lg border border-input bg-background px-3 py-2.5 text-sm leading-relaxed text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
        />
        {galat.sasaran ? (
          <p className="text-xs text-destructive">{galat.sasaran}</p>
        ) : null}
      </div>

      {/* Perkiraan Jumlah Peserta */}
      <div className="space-y-1.5 sm:max-w-xs">
        <Label htmlFor="t3-peserta">Perkiraan Jumlah Peserta</Label>
        <Input
          id="t3-peserta"
          type="number"
          min={0}
          disabled={!bisaEdit}
          value={nilai.target_peserta}
          onChange={(e) =>
            onUbah({
              ...nilai,
              target_peserta: Number.isFinite(e.target.valueAsNumber)
                ? Math.max(0, Math.trunc(e.target.valueAsNumber))
                : 0,
            })
          }
          aria-invalid={Boolean(galat.target_peserta)}
          className="min-h-11"
        />
        <p className="text-xs text-muted-foreground">
          Angka ini menjadi jumlah awal peserta pada baris HTM di Tahap 6 (RAB).
        </p>
        {galat.target_peserta ? (
          <p className="text-xs text-destructive">{galat.target_peserta}</p>
        ) : null}
      </div>
    </div>
  );
}
