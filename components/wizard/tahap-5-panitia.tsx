"use client";

import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Lock,
  Plus,
  Search,
  Trash2,
  UserPlus,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  CONTOH_SIE_PANITIA,
  cariDuplikatPanitia,
  urutkanPanitiaBaku,
} from "@/lib/data/wizard-helpers";
import type { Anggota, KelompokPanitia, Panitia } from "@/lib/types/database";

function buatIdSementaraPanitia(): string {
  return `pan-${crypto.randomUUID()}`;
}

interface Tahap5Props {
  kegiatanId: string;
  panitia: Panitia[];
  daftarAnggota: Pick<
    Anggota,
    "id" | "nama" | "nim" | "prodi" | "peran" | "departemen_id"
  >[];
  bisaEdit: boolean;
  bolehEditSteering: boolean;
  onUbah: (baru: Panitia[]) => void;
}

export function Tahap5Panitia({
  kegiatanId,
  panitia,
  daftarAnggota,
  bisaEdit,
  bolehEditSteering,
  onUbah,
}: Tahap5Props) {
  const [modeTambah, setModeTambah] = useState<"anggota" | "manual">("anggota");
  const [cariAnggota, setCariAnggota] = useState("");
  const [kelompokBaru, setKelompokBaru] = useState<"inti" | "sie">("sie");
  const [sieBaru, setSieBaru] = useState<string>(CONTOH_SIE_PANITIA[0]);
  const [jabatanBaru, setJabatanBaru] = useState<string>("Anggota");

  // Form manual non-anggota
  const [manualNama, setManualNama] = useState("");
  const [manualIdentitas, setManualIdentitas] = useState("");
  const [manualProdi, setManualProdi] = useState("");
  const [galatManual, setGalatManual] = useState<string | null>(null);

  const bagianA = panitia.filter(
    (p) => p.kelompok === "pimpinan" || p.kelompok === "steering",
  );
  const bagianB = panitia.filter(
    (p) => p.kelompok === "inti" || p.kelompok === "sie",
  );

  const duplikat = useMemo(() => cariDuplikatPanitia(panitia), [panitia]);

  const anggotaTersaring = useMemo(() => {
    const q = cariAnggota.trim().toLowerCase();
    if (!q) return daftarAnggota;
    return daftarAnggota.filter(
      (a) =>
        a.nama.toLowerCase().includes(q) ||
        (a.nim ?? "").toLowerCase().includes(q),
    );
  }, [cariAnggota, daftarAnggota]);

  const terapkanUrutan = (listBagianB: Panitia[]) => {
    const gabungan = [...bagianA, ...listBagianB].map((item, idx) => ({
      ...item,
      urutan: idx + 1,
    }));
    onUbah(gabungan);
  };

  const tambahDariAnggota = (
    a: Pick<Anggota, "id" | "nama" | "nim" | "prodi">,
  ) => {
    const baris: Panitia = {
      id: buatIdSementaraPanitia(),
      kegiatan_id: kegiatanId,
      anggota_id: a.id,
      nama: a.nama,
      identitas: a.nim ?? "",
      prodi: a.prodi ?? "",
      kelompok: kelompokBaru,
      sie: kelompokBaru === "sie" ? sieBaru : null,
      jabatan:
        kelompokBaru === "inti"
          ? jabatanBaru === "Sekretaris" || jabatanBaru === "Bendahara"
            ? jabatanBaru
            : "Sekretaris"
          : jabatanBaru,
      urutan: panitia.length + 1,
      dapat_sertifikat: true,
    };
    terapkanUrutan([...bagianB, baris]);
  };

  const tambahManual = () => {
    if (!manualNama.trim()) {
      setGalatManual("Nama panitia non-anggota wajib diisi.");
      return;
    }
    if (!manualProdi.trim()) {
      setGalatManual("Program studi wajib diisi.");
      return;
    }
    setGalatManual(null);
    const baris: Panitia = {
      id: buatIdSementaraPanitia(),
      kegiatan_id: kegiatanId,
      anggota_id: null,
      nama: manualNama.trim(),
      identitas: manualIdentitas.trim(),
      prodi: manualProdi.trim(),
      kelompok: kelompokBaru,
      sie: kelompokBaru === "sie" ? sieBaru : null,
      jabatan:
        kelompokBaru === "inti"
          ? jabatanBaru === "Sekretaris" || jabatanBaru === "Bendahara"
            ? jabatanBaru
            : "Sekretaris"
          : jabatanBaru,
      urutan: panitia.length + 1,
      dapat_sertifikat: true,
    };
    terapkanUrutan([...bagianB, baris]);
    setManualNama("");
    setManualIdentitas("");
    setManualProdi("");
  };

  const geserBagianB = (idx: number, arah: -1 | 1) => {
    const target = idx + arah;
    if (target < 0 || target >= bagianB.length) return;
    const salinan = [...bagianB];
    const tmp = salinan[idx]!;
    salinan[idx] = salinan[target]!;
    salinan[target] = tmp;
    terapkanUrutan(salinan);
  };

  const hapusBagianB = (id: string) => {
    terapkanUrutan(bagianB.filter((p) => p.id !== id));
  };

  return (
    <div className="space-y-6">
      {/* Bagian A: Pimpinan & Steering (BR-3 Terkunci untuk Departemen) */}
      <section className="space-y-3 rounded-xl border border-border bg-muted/30 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Bagian A · Pimpinan dan Steering Committee
            </h3>
            <p className="text-xs text-muted-foreground">
              Pelindung, Penasihat, Penanggung Jawab, dan Steering Committee hanya
              diisi oleh BPH.
            </p>
          </div>
          <Badge variant="outline" className="gap-1">
            <Lock className="size-3" aria-hidden="true" />
            {bolehEditSteering ? "Akses BPH" : "Terkunci (Khusus BPH)"}
          </Badge>
        </div>

        {bagianA.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border bg-card p-3 text-xs text-muted-foreground">
            Belum ada data Pimpinan &amp; Steering dari BPH. Anda tetap dapat mengisi
            Bagian B di bawah.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {bagianA.map((p) => (
              <li
                key={p.id}
                className="rounded-lg border border-border bg-card px-3 py-2.5 text-xs"
              >
                <span className="block font-semibold text-foreground">
                  {p.jabatan}
                </span>
                <span className="mt-0.5 block text-sm text-foreground">
                  {p.nama}
                </span>
                <span className="block text-muted-foreground">
                  {p.identitas || "-"} · {p.prodi || "-"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Peringatan Duplikat (non-pemblokir) */}
      {duplikat.length > 0 ? (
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
            Peringatan: nama berikut tercatat lebih dari sekali di kepanitiaan:{" "}
            <strong>{duplikat.join(", ")}</strong>. (Boleh dilanjutkan jika memang
            merangkap).
          </span>
        </div>
      ) : null}

      {/* Bagian B: Panitia Pelaksana */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-semibold text-foreground">
              Bagian B · Panitia Pelaksana
            </h3>
            <p className="text-xs text-muted-foreground">
              Ketua Pelaksana tersinkronisasi dari Tahap 2. Koordinator sie bersifat
              opsional.
            </p>
          </div>

          {bisaEdit && panitia.length > 1 ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onUbah(urutkanPanitiaBaku(panitia))}
              className="min-h-11 gap-1.5 text-xs"
            >
              <ArrowUpDown className="size-3.5" aria-hidden="true" />
              Susun Urutan Baku
            </Button>
          ) : null}
        </div>

        {/* Daftar Panitia Bagian B */}
        {bagianB.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
            Belum ada panitia pelaksana. Tambahkan anggota atau input manual di bawah.
          </p>
        ) : (
          <ul className="divide-y divide-border rounded-xl border border-border bg-card">
            {bagianB.map((p, idx) => (
              <li
                key={p.id}
                className="flex flex-col gap-2 px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-primary">
                      {p.kelompok === "sie" && p.sie ? `${p.sie} · ` : ""}
                      {p.jabatan}
                    </span>
                    {p.anggota_id === null ? (
                      <Badge variant="outline">Non-Anggota</Badge>
                    ) : null}
                  </div>
                  <p className="truncate text-sm font-medium text-foreground">
                    {p.nama}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {p.identitas || "Tanpa NIM"} · {p.prodi || "-"}
                  </p>
                </div>

                {bisaEdit ? (
                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={idx === 0}
                      onClick={() => geserBagianB(idx, -1)}
                      aria-label="Geser panitia naik"
                      className="min-h-11 min-w-11"
                    >
                      <ArrowUp className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      disabled={idx === bagianB.length - 1}
                      onClick={() => geserBagianB(idx, 1)}
                      aria-label="Geser panitia turun"
                      className="min-h-11 min-w-11"
                    >
                      <ArrowDown className="size-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => hapusBagianB(p.id)}
                      aria-label={`Hapus ${p.nama}`}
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

        {/* Panel Tambah Panitia */}
        {bisaEdit ? (
          <div className="space-y-4 rounded-xl border border-border bg-muted/20 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold text-foreground">
                Tambah Panitia Pelaksana
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setModeTambah("anggota")}
                  className={`min-h-11 rounded-full border px-3.5 text-xs font-medium transition-colors ${
                    modeTambah === "anggota"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground"
                  }`}
                >
                  Pilih Anggota Hima
                </button>
                <button
                  type="button"
                  onClick={() => setModeTambah("manual")}
                  className={`min-h-11 rounded-full border px-3.5 text-xs font-medium transition-colors ${
                    modeTambah === "manual"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-muted-foreground"
                  }`}
                >
                  Tambah Manual (Non-Anggota)
                </button>
              </div>
            </div>

            {/* Pilihan Posisi / Sie */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <Label htmlFor="t5-kel" className="text-xs">
                  Kelompok
                </Label>
                <select
                  id="t5-kel"
                  value={kelompokBaru}
                  onChange={(e) => {
                    const val = e.target.value as Extract<
                      KelompokPanitia,
                      "inti" | "sie"
                    >;
                    setKelompokBaru(val);
                    setJabatanBaru(val === "inti" ? "Sekretaris" : "Anggota");
                  }}
                  className="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  <option value="inti">Panitia Inti</option>
                  <option value="sie">Sie Kegiatan</option>
                </select>
              </div>

              {kelompokBaru === "sie" ? (
                <div className="space-y-1">
                  <Label htmlFor="t5-sie" className="text-xs">
                    Nama Sie
                  </Label>
                  <select
                    id="t5-sie"
                    value={sieBaru}
                    onChange={(e) => setSieBaru(e.target.value)}
                    className="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                  >
                    {CONTOH_SIE_PANITIA.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              ) : null}

              <div className="space-y-1">
                <Label htmlFor="t5-jab" className="text-xs">
                  Jabatan
                </Label>
                <select
                  id="t5-jab"
                  value={jabatanBaru}
                  onChange={(e) => setJabatanBaru(e.target.value)}
                  className="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
                >
                  {kelompokBaru === "inti" ? (
                    <>
                      <option value="Sekretaris">Sekretaris</option>
                      <option value="Bendahara">Bendahara</option>
                    </>
                  ) : (
                    <>
                      <option value="Koordinator">Koordinator</option>
                      <option value="Anggota">Anggota</option>
                    </>
                  )}
                </select>
              </div>
            </div>

            {modeTambah === "anggota" ? (
              <div className="space-y-3">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    value={cariAnggota}
                    onChange={(e) => setCariAnggota(e.target.value)}
                    placeholder="Cari nama atau NIM anggota..."
                    aria-label="Cari anggota panitia"
                    className="min-h-11 bg-background pl-9"
                  />
                </div>
                <div className="grid max-h-48 grid-cols-1 gap-2 overflow-y-auto sm:grid-cols-2">
                  {anggotaTersaring.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => tambahDariAnggota(a)}
                      className="flex min-h-11 items-center justify-between gap-2 rounded-lg border border-border bg-background px-3 py-2 text-left text-xs transition-colors hover:bg-accent"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-semibold text-foreground">
                          {a.nama}
                        </span>
                        <span className="block truncate text-muted-foreground">
                          {a.nim ?? "-"} · {a.prodi ?? "-"}
                        </span>
                      </span>
                      <Plus className="size-4 shrink-0 text-primary" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {galatManual ? (
                  <p className="text-xs text-destructive">{galatManual}</p>
                ) : null}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="space-y-1">
                    <Label htmlFor="t5-mnama" className="text-xs">
                      Nama Lengkap
                    </Label>
                    <Input
                      id="t5-mnama"
                      value={manualNama}
                      onChange={(e) => setManualNama(e.target.value)}
                      placeholder="Contoh: Bima Mahasiswa Baru"
                      className="min-h-11 bg-background"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="t5-mid" className="text-xs">
                      NIM / Identitas (Opsional)
                    </Label>
                    <Input
                      id="t5-mid"
                      value={manualIdentitas}
                      onChange={(e) => setManualIdentitas(e.target.value)}
                      placeholder="NIM / No. Mahasiswa"
                      className="min-h-11 bg-background"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="t5-mprodi" className="text-xs">
                      Program Studi
                    </Label>
                    <Input
                      id="t5-mprodi"
                      value={manualProdi}
                      onChange={(e) => setManualProdi(e.target.value)}
                      placeholder="Contoh: Teknik Komputer & Bisnis"
                      className="min-h-11 bg-background"
                    />
                  </div>
                </div>
                <Button
                  type="button"
                  onClick={tambahManual}
                  className="min-h-11 gap-2"
                >
                  <UserPlus className="size-4" aria-hidden="true" />
                  Tambahkan ke Panitia
                </Button>
              </div>
            )}
          </div>
        ) : null}
      </section>
    </div>
  );
}
