"use client";

import { Check, Pencil, Plus, RotateCcw, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { susunPenandatanganOtomatis } from "@/lib/data/wizard-helpers";
import type {
  Anggota,
  OrganisasiMitra,
  Pejabat,
  Penandatangan,
} from "@/lib/types/database";

export interface StateTahap2 {
  ketua_pelaksana_id: string | null;
  sertakan_dekan: boolean;
  penandatangan: Penandatangan[];
}

interface Tahap2Props {
  dokumenId: string;
  nilai: StateTahap2;
  kerjaSama: boolean;
  mitra: OrganisasiMitra | null;
  daftarAnggota: Pick<
    Anggota,
    "id" | "nama" | "nim" | "prodi" | "peran" | "departemen_id"
  >[];
  daftarPejabat: Pejabat[];
  bisaEdit: boolean;
  galatKetua?: string;
  onUbah: (baru: StateTahap2) => void;
}

function buatIdPenandatangan(): string {
  return `ttd-${crypto.randomUUID()}`;
}

export function Tahap2TandaTangan({
  dokumenId,
  nilai,
  kerjaSama,
  mitra,
  daftarAnggota,
  daftarPejabat,
  bisaEdit,
  galatKetua,
  onUbah,
}: Tahap2Props) {
  const [cariAnggota, setCariAnggota] = useState("");
  const [sedangEditId, setSedangEditId] = useState<string | null>(null);

  const anggotaTersaring = useMemo(() => {
    const q = cariAnggota.trim().toLowerCase();
    if (!q) return daftarAnggota;
    return daftarAnggota.filter(
      (a) =>
        a.nama.toLowerCase().includes(q) ||
        (a.nim ?? "").toLowerCase().includes(q),
    );
  }, [cariAnggota, daftarAnggota]);

  const ketuaTerpilih =
    daftarAnggota.find((a) => a.id === nilai.ketua_pelaksana_id) ?? null;

  const pilihKetuaPelaksana = (ketuaId: string) => {
    const ketua = daftarAnggota.find((a) => a.id === ketuaId) ?? null;
    if (!ketua) return;

    const adaKetua = nilai.penandatangan.some(
      (p) => p.jabatan.toLowerCase() === "ketua pelaksana",
    );

    const penandatanganBaru = adaKetua
      ? nilai.penandatangan.map((p) =>
          p.jabatan.toLowerCase() === "ketua pelaksana" && !p.diganti_manual
            ? {
                ...p,
                nama: ketua.nama,
                identitas: ketua.nim ? `NIM. ${ketua.nim}` : "",
              }
            : p,
        )
      : susunPenandatanganOtomatis({
          dokumenId,
          daftarPejabat,
          sertakanDekan: nilai.sertakan_dekan,
          kerjaSama,
          mitra,
          ketuaPelaksana: ketua,
          existing: nilai.penandatangan,
        });

    onUbah({
      ketua_pelaksana_id: ketuaId,
      sertakan_dekan: nilai.sertakan_dekan,
      penandatangan: penandatanganBaru,
    });
  };

  const toggleDekan = (sertakan: boolean) => {
    const pejabatDekan = daftarPejabat.find((p) => p.kode === "dekan");
    let daftar = nilai.penandatangan.filter(
      (p) => !p.jabatan.toLowerCase().includes("dekan"),
    );

    if (sertakan && pejabatDekan) {
      daftar = [
        ...daftar,
        {
          id: buatIdPenandatangan(),
          dokumen_id: dokumenId,
          jabatan: pejabatDekan.jabatan,
          nama: pejabatDekan.nama,
          identitas: pejabatDekan.identitas,
          wajib: false,
          diganti_manual: false,
          urutan: daftar.length + 1,
        },
      ];
    }

    onUbah({
      ...nilai,
      sertakan_dekan: sertakan,
      penandatangan: daftar.map((item, idx) => ({ ...item, urutan: idx + 1 })),
    });
  };

  const ubahBaris = (
    id: string,
    patch: Partial<Pick<Penandatangan, "jabatan" | "nama" | "identitas">>,
  ) => {
    const next = nilai.penandatangan.map((p) =>
      p.id === id ? { ...p, ...patch, diganti_manual: true } : p,
    );
    onUbah({ ...nilai, penandatangan: next });
  };

  const hapusBaris = (id: string) => {
    const target = nilai.penandatangan.find((p) => p.id === id);
    if (!target || target.wajib) return;
    if (sedangEditId === id) setSedangEditId(null);

    const sisa = nilai.penandatangan
      .filter((p) => p.id !== id)
      .map((p, idx) => ({ ...p, urutan: idx + 1 }));

    const masihAdaDekan = sisa.some((p) =>
      p.jabatan.toLowerCase().includes("dekan"),
    );

    onUbah({
      ...nilai,
      sertakan_dekan: masihAdaDekan,
      penandatangan: sisa,
    });
  };

  const tambahPenandatanganOpsional = () => {
    const idBaru = buatIdPenandatangan();
    const barisBaru: Penandatangan = {
      id: idBaru,
      dokumen_id: dokumenId,
      jabatan: "Penandatangan Tambahan",
      nama: "Nama Penandatangan",
      identitas: "",
      wajib: false,
      diganti_manual: true,
      urutan: nilai.penandatangan.length + 1,
    };
    setSedangEditId(idBaru);
    onUbah({
      ...nilai,
      penandatangan: [...nilai.penandatangan, barisBaru],
    });
  };

  const muatUlangOtomatis = () => {
    const ketua =
      daftarAnggota.find((a) => a.id === nilai.ketua_pelaksana_id) ?? null;
    setSedangEditId(null);
    const susunan = susunPenandatanganOtomatis({
      dokumenId,
      daftarPejabat,
      sertakanDekan: nilai.sertakan_dekan,
      kerjaSama,
      mitra,
      ketuaPelaksana: ketua,
      existing: [],
    });
    onUbah({ ...nilai, penandatangan: susunan });
  };

  return (
    <div className="space-y-6">
      {/* Pilih Ketua Pelaksana */}
      <div className="space-y-3 rounded-xl border border-border bg-muted/20 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <Label htmlFor="t2-cari-ketua" className="text-sm font-semibold">
              Ketua Pelaksana
            </Label>
            <p className="text-xs text-muted-foreground">
              Dipilih dari database anggota. Otomatis menjadi penandatangan wajib dan
              Ketua Pelaksana di susunan kepanitiaan.
            </p>
          </div>
          {ketuaTerpilih ? (
            <Badge variant="secondary">Terpilih: {ketuaTerpilih.nama}</Badge>
          ) : null}
        </div>

        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="t2-cari-ketua"
            disabled={!bisaEdit}
            value={cariAnggota}
            onChange={(e) => setCariAnggota(e.target.value)}
            placeholder="Ketik nama atau NIM anggota..."
            className="min-h-11 bg-background pl-9"
          />
        </div>

        <div className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
          {anggotaTersaring.map((a) => {
            const aktif = a.id === nilai.ketua_pelaksana_id;
            return (
              <button
                key={a.id}
                type="button"
                disabled={!bisaEdit}
                onClick={() => pilihKetuaPelaksana(a.id)}
                className={`flex min-h-11 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                  aktif
                    ? "border-primary bg-accent text-accent-foreground"
                    : "border-border bg-background hover:bg-muted"
                }`}
              >
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-foreground">
                    {a.nama}
                  </span>
                  <span className="block truncate text-muted-foreground">
                    {a.nim ? `NIM ${a.nim}` : "Tanpa NIM"} · {a.prodi ?? "-"}
                  </span>
                </span>
                {aktif ? <Check className="size-4 shrink-0 text-primary" /> : null}
              </button>
            );
          })}
        </div>

        {galatKetua ? (
          <p className="text-xs text-destructive">{galatKetua}</p>
        ) : null}
      </div>

      {/* Opsi Dekan */}
      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-border bg-card px-3.5 py-2.5 text-sm">
        <input
          type="checkbox"
          disabled={!bisaEdit}
          checked={nilai.sertakan_dekan}
          onChange={(e) => toggleDekan(e.target.checked)}
          className="size-4 accent-primary"
        />
        <span>
          <strong className="font-medium text-foreground">
            Sertakan Tanda Tangan Dekan (Opsional)
          </strong>
          <span className="block text-xs text-muted-foreground">
            Centang bila kegiatan memerlukan persetujuan tingkat fakultas. Dapat dihapus
            kembali kapan saja.
          </span>
        </span>
      </label>

      {/* Daftar Penandatangan */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Daftar Penandatangan Lembar Pengesahan
            </h3>
            <p className="text-xs text-muted-foreground">
              6 penandatangan wajib: Ketua Pelaksana, Ketua HIMTEKBI, Ketua BEM, Ketua
              DPM, Kemahasiswaan, dan Wakil Rektor. Penandatangan opsional dapat dihapus.
            </p>
          </div>

          {bisaEdit ? (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={muatUlangOtomatis}
                className="min-h-11 gap-1.5 text-xs"
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset Baku
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={tambahPenandatanganOpsional}
                className="min-h-11 gap-1.5 text-xs"
              >
                <Plus className="size-3.5" aria-hidden="true" />
                Tambah Penandatangan
              </Button>
            </div>
          ) : null}
        </div>

        <ul className="space-y-2.5">
          {nilai.penandatangan.map((p, idx) => {
            const sedangEdit = sedangEditId === p.id;
            return (
              <li
                key={p.id}
                className="rounded-xl border border-border bg-card p-3.5"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-medium text-muted-foreground">
                        #{idx + 1}
                      </span>
                      <span className="text-sm font-semibold text-foreground">
                        {p.jabatan}
                      </span>
                      <Badge variant={p.wajib ? "secondary" : "outline"}>
                        {p.wajib ? "Wajib" : "Opsional"}
                      </Badge>
                      {p.diganti_manual ? (
                        <Badge variant="outline">Diubah Manual</Badge>
                      ) : null}
                    </div>
                    <p className="text-sm text-foreground">{p.nama}</p>
                    <p className="text-xs text-muted-foreground">
                      {p.identitas || "Identitas belum diisi"}
                    </p>
                  </div>

                  {bisaEdit ? (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setSedangEditId(sedangEdit ? null : p.id)
                        }
                        className="min-h-11 gap-1.5 text-xs"
                      >
                        <Pencil className="size-3.5" />
                        {sedangEdit ? "Selesai Edit" : "Ganti Manual"}
                      </Button>

                      {!p.wajib ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => hapusBaris(p.id)}
                          aria-label={`Hapus penandatangan ${p.jabatan}`}
                          className="min-h-11 gap-1.5 text-xs text-destructive"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                          Hapus
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </div>

                {sedangEdit && bisaEdit ? (
                  <div className="mt-3 grid grid-cols-1 gap-3 border-t border-border pt-3 sm:grid-cols-3">
                    <div className="space-y-1">
                      <Label htmlFor={`ttd-jab-${p.id}`} className="text-xs">
                        Jabatan
                      </Label>
                      <Input
                        id={`ttd-jab-${p.id}`}
                        value={p.jabatan}
                        onChange={(e) =>
                          ubahBaris(p.id, { jabatan: e.target.value })
                        }
                        className="min-h-11"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`ttd-nama-${p.id}`} className="text-xs">
                        Nama Penandatangan
                      </Label>
                      <Input
                        id={`ttd-nama-${p.id}`}
                        value={p.nama}
                        onChange={(e) => ubahBaris(p.id, { nama: e.target.value })}
                        className="min-h-11"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor={`ttd-id-${p.id}`} className="text-xs">
                        NIM / NUPTK
                      </Label>
                      <Input
                        id={`ttd-id-${p.id}`}
                        value={p.identitas}
                        onChange={(e) =>
                          ubahBaris(p.id, { identitas: e.target.value })
                        }
                        className="min-h-11"
                      />
                    </div>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
