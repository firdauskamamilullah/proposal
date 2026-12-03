"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { JenisKegiatan, OrganisasiMitra } from "@/lib/types/database";
import { JENIS_KEGIATAN } from "@/lib/validators/skema";

export interface StateTahap1 {
  nama: string;
  tema: string;
  jenis: JenisKegiatan;
  kerja_sama: boolean;
  mitra_id: string | null;
  target_peserta: number;
  periode: string;
}

interface Tahap1Props {
  nilai: StateTahap1;
  departemenNama: string;
  daftarMitra: OrganisasiMitra[];
  bisaEdit: boolean;
  galat: Partial<Record<keyof StateTahap1, string>>;
  onUbah: (baru: StateTahap1) => void;
}

export function Tahap1Informasi({
  nilai,
  departemenNama,
  daftarMitra,
  bisaEdit,
  galat,
  onUbah,
}: Tahap1Props) {
  return (
    <div className="space-y-5">
      <div className="space-y-1.5">
        <Label htmlFor="t1-dept">Departemen Pengusul</Label>
        <Input
          id="t1-dept"
          value={departemenNama}
          disabled
          readOnly
          className="min-h-11 bg-muted"
        />
        <p className="text-xs text-muted-foreground">
          Otomatis terisi dari akun departemen Anda dan tidak dapat diubah.
        </p>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="t1-nama">Nama Kegiatan</Label>
        <Input
          id="t1-nama"
          disabled={!bisaEdit}
          value={nilai.nama}
          onChange={(e) => onUbah({ ...nilai, nama: e.target.value })}
          placeholder="Contoh: Tech to School & Aplikasi Komputer"
          aria-invalid={Boolean(galat.nama)}
          className="min-h-11"
        />
        {galat.nama ? (
          <p className="text-xs text-destructive">{galat.nama}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="t1-tema">Tema Kegiatan</Label>
        <Input
          id="t1-tema"
          disabled={!bisaEdit}
          value={nilai.tema}
          onChange={(e) => onUbah({ ...nilai, tema: e.target.value })}
          placeholder="Contoh: Membangun Literasi Digital Mahasiswa dan Pelajar"
          aria-invalid={Boolean(galat.tema)}
          className="min-h-11"
        />
        {galat.tema ? (
          <p className="text-xs text-destructive">{galat.tema}</p>
        ) : null}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="t1-jenis">Jenis Kegiatan</Label>
          <select
            id="t1-jenis"
            disabled={!bisaEdit}
            value={nilai.jenis}
            onChange={(e) =>
              onUbah({ ...nilai, jenis: e.target.value as JenisKegiatan })
            }
            className="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
          >
            {JENIS_KEGIATAN.map((j) => (
              <option key={j} value={j}>
                {j}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="t1-periode">Periode Kepengurusan</Label>
          <Input
            id="t1-periode"
            disabled={!bisaEdit}
            value={nilai.periode}
            onChange={(e) => onUbah({ ...nilai, periode: e.target.value })}
            placeholder="2026/2027"
            className="min-h-11"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label>Kegiatan Kerja Sama</Label>
        <div className="grid grid-cols-2 gap-2.5 sm:max-w-sm">
          <button
            type="button"
            disabled={!bisaEdit}
            onClick={() =>
              onUbah({ ...nilai, kerja_sama: false, mitra_id: null })
            }
            className={`min-h-11 rounded-lg border px-3 text-sm font-medium transition-colors ${
              !nilai.kerja_sama
                ? "border-primary bg-accent text-accent-foreground"
                : "border-border bg-background text-muted-foreground hover:bg-muted"
            }`}
          >
            Tidak (Mandiri)
          </button>
          <button
            type="button"
            disabled={!bisaEdit}
            onClick={() => onUbah({ ...nilai, kerja_sama: true })}
            className={`min-h-11 rounded-lg border px-3 text-sm font-medium transition-colors ${
              nilai.kerja_sama
                ? "border-primary bg-accent text-accent-foreground"
                : "border-border bg-background text-muted-foreground hover:bg-muted"
            }`}
          >
            Ya (Kerja Sama)
          </button>
        </div>
      </div>

      {nilai.kerja_sama ? (
        <div className="space-y-1.5">
          <Label htmlFor="t1-mitra">Organisasi Mitra</Label>
          <select
            id="t1-mitra"
            disabled={!bisaEdit}
            value={nilai.mitra_id ?? ""}
            aria-invalid={Boolean(galat.mitra_id)}
            onChange={(e) =>
              onUbah({
                ...nilai,
                mitra_id: e.target.value ? e.target.value : null,
              })
            }
            className="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-60"
          >
            <option value="">-- Pilih organisasi mitra --</option>
            {daftarMitra.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nama} (Ketua: {m.nama_ketua})
              </option>
            ))}
          </select>
          {galat.mitra_id ? (
            <p className="text-xs text-destructive">{galat.mitra_id}</p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
