"use client";

import {
  CheckCircle2,
  Info,
  KeyRound,
  Pencil,
  Search,
  ShieldCheck,
  UserCheck,
  UserPlus,
  UserX,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState, useTransition } from "react";
import {
  aksiEditPengguna,
  aksiTambahPengguna,
  aksiUbahStatusPengguna,
} from "@/app/actions/pengguna";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { labelPeran } from "@/lib/auth/skema";
import type { AnggotaDenganDepartemen } from "@/lib/data/pengguna";
import type { Departemen, PeranAnggota } from "@/lib/types/database";
import {
  DAFTAR_PERAN_DENGAN_FUNGSI,
  editPenggunaSkema,
  KATA_SANDI_DEFAULT_BARU,
  tambahPenggunaSkema,
} from "@/lib/validators/pengguna";

interface PanelManajemenUserProps {
  adminSaatIniId: string;
  daftarAnggota: AnggotaDenganDepartemen[];
  daftarDepartemen: Departemen[];
}

interface FormStatePengguna {
  id: string;
  nama: string;
  email: string;
  nim: string;
  prodi: string;
  no_hp: string;
  peran: PeranAnggota;
  departemen_id: string;
}

function buatFormKosong(defaultDepartemenId: string): FormStatePengguna {
  return {
    id: "",
    nama: "",
    email: "",
    nim: "",
    prodi: "Teknik Komputer & Bisnis",
    no_hp: "",
    peran: "koordinator_departemen",
    departemen_id: defaultDepartemenId,
  };
}

export function PanelManajemenUser({
  adminSaatIniId,
  daftarAnggota,
  daftarDepartemen,
}: PanelManajemenUserProps) {
  const router = useRouter();
  const [sedangProses, mulaiTransisi] = useTransition();

  const [kataKunci, setKataKunci] = useState("");
  const [filterPeran, setFilterPeran] = useState<string>("semua");
  const [filterStatus, setFilterStatus] = useState<"semua" | "aktif" | "nonaktif">(
    "semua",
  );

  const [dialogTerbuka, setDialogTerbuka] = useState(false);
  const [modeDialog, setModeDialog] = useState<"tambah" | "edit">("tambah");
  const [form, setForm] = useState<FormStatePengguna>(() =>
    buatFormKosong(daftarDepartemen[0]?.id ?? ""),
  );
  const [galatForm, setGalatForm] = useState<string | null>(null);
  const [umpanBalik, setUmpanBalik] = useState<{
    sukses: boolean;
    pesan: string;
  } | null>(null);

  const daftarTersaring = useMemo(() => {
    const q = kataKunci.trim().toLowerCase();
    return daftarAnggota.filter((a) => {
      if (filterPeran !== "semua" && a.peran !== filterPeran) return false;
      if (filterStatus === "aktif" && !a.aktif) return false;
      if (filterStatus === "nonaktif" && a.aktif) return false;
      if (!q) return true;
      return (
        a.nama.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        (a.nim ?? "").toLowerCase().includes(q) ||
        (a.departemenNama ?? "").toLowerCase().includes(q)
      );
    });
  }, [daftarAnggota, filterPeran, filterStatus, kataKunci]);

  const infoPeranTerpilih =
    DAFTAR_PERAN_DENGAN_FUNGSI.find((p) => p.peran === form.peran) ??
    DAFTAR_PERAN_DENGAN_FUNGSI[0]!;

  const jumlahAktif = daftarAnggota.filter((a) => a.aktif).length;
  const jumlahNonaktif = daftarAnggota.length - jumlahAktif;

  const bukaTambah = () => {
    setModeDialog("tambah");
    setForm(buatFormKosong(daftarDepartemen[0]?.id ?? ""));
    setGalatForm(null);
    setDialogTerbuka(true);
  };

  const bukaEdit = (item: AnggotaDenganDepartemen) => {
    setModeDialog("edit");
    setForm({
      id: item.id,
      nama: item.nama,
      email: item.email,
      nim: item.nim ?? "",
      prodi: item.prodi ?? "",
      no_hp: item.no_hp ?? "",
      peran: item.peran,
      departemen_id: item.departemen_id ?? daftarDepartemen[0]?.id ?? "",
    });
    setGalatForm(null);
    setDialogTerbuka(true);
  };

  const simpanForm = (e: React.FormEvent) => {
    e.preventDefault();
    setGalatForm(null);

    if (modeDialog === "tambah") {
      const payload = {
        nama: form.nama,
        email: form.email,
        nim: form.nim,
        prodi: form.prodi,
        no_hp: form.no_hp,
        peran: form.peran,
        departemen_id:
          form.peran === "koordinator_departemen" ? form.departemen_id : null,
      };
      const cek = tambahPenggunaSkema.safeParse(payload);
      if (!cek.success) {
        setGalatForm(cek.error.issues[0]?.message ?? "Data pengguna belum valid.");
        return;
      }

      mulaiTransisi(async () => {
        const hasil = await aksiTambahPengguna(payload);
        if (!hasil.sukses) {
          setGalatForm(hasil.pesan);
          return;
        }
        setDialogTerbuka(false);
        setUmpanBalik(hasil);
        router.refresh();
      });
      return;
    }

    const payloadEdit = {
      id: form.id,
      nama: form.nama,
      nim: form.nim,
      prodi: form.prodi,
      no_hp: form.no_hp,
      peran: form.peran,
      departemen_id:
        form.peran === "koordinator_departemen" ? form.departemen_id : null,
    };
    const cekEdit = editPenggunaSkema.safeParse(payloadEdit);
    if (!cekEdit.success) {
      setGalatForm(cekEdit.error.issues[0]?.message ?? "Data pembaruan belum valid.");
      return;
    }

    mulaiTransisi(async () => {
      const hasil = await aksiEditPengguna(payloadEdit);
      if (!hasil.sukses) {
        setGalatForm(hasil.pesan);
        return;
      }
      setDialogTerbuka(false);
      setUmpanBalik(hasil);
      router.refresh();
    });
  };

  const toggleStatus = (item: AnggotaDenganDepartemen) => {
    setUmpanBalik(null);
    mulaiTransisi(async () => {
      const hasil = await aksiUbahStatusPengguna(item.id, !item.aktif);
      setUmpanBalik(hasil);
      if (hasil.sukses) {
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Tombol Tambah */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Manajemen User
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Kelola akun pengurus dan pejabat sesuai peran serta kewenangan masing-masing.
          </p>
        </div>

        <Button
          type="button"
          onClick={bukaTambah}
          className="min-h-11 gap-2 self-start sm:self-auto"
        >
          <UserPlus className="size-4" aria-hidden="true" />
          Tambah User
        </Button>
      </div>

      {/* Ringkasan & Info Kata Sandi Bawaan */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-1">
            <CardDescription>Total Akun Terdaftar</CardDescription>
            <CardTitle className="text-2xl">{daftarAnggota.length}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {jumlahAktif} aktif · {jumlahNonaktif} nonaktif
          </CardContent>
        </Card>

        <Card className="sm:col-span-2">
          <CardHeader className="pb-1">
            <CardTitle className="flex items-center gap-2 text-sm">
              <KeyRound className="size-4 text-primary" aria-hidden="true" />
              Kata Sandi Bawaan Akun Baru
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs leading-relaxed text-muted-foreground">
            Setiap user yang ditambahkan otomatis menggunakan kata sandi awal{" "}
            <code className="rounded bg-muted px-1.5 py-0.5 font-mono font-semibold text-foreground">
              {KATA_SANDI_DEFAULT_BARU}
            </code>
            . Setelah berhasil masuk, user dapat menggantinya kapan saja melalui menu{" "}
            <strong className="text-foreground">Ubah Kata Sandi</strong> di sidebar.
          </CardContent>
        </Card>
      </div>

      {/* Umpan balik aksi */}
      {umpanBalik ? (
        <div
          role={umpanBalik.sukses ? "status" : "alert"}
          className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
            umpanBalik.sukses
              ? "border-primary/30 bg-accent text-accent-foreground"
              : "border-destructive/30 bg-destructive/10 text-destructive"
          }`}
        >
          <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{umpanBalik.pesan}</span>
        </div>
      ) : null}

      {/* Panduan Fungsi Setiap Peran */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
            Fungsi Masing-Masing Peran
          </CardTitle>
          <CardDescription>
            Admin dapat membuat seluruh peran di bawah ini sesuai struktur kepengurusan.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
            {DAFTAR_PERAN_DENGAN_FUNGSI.map((item) => (
              <div
                key={item.peran}
                className="rounded-lg border border-border border-l-4 border-l-primary bg-secondary/50 p-3 text-xs"
              >
                <Badge variant="secondary" className="mb-1.5 font-semibold">
                  {item.label}
                </Badge>
                <p className="leading-relaxed text-muted-foreground">
                  {item.fungsi}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Filter & Pencarian */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Daftar Pengguna</CardTitle>
          <CardDescription>
            Akun yang dinonaktifkan tidak bisa login, namun riwayat proposal dan panitianya tetap aman tersimpan.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div className="relative">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={kataKunci}
                onChange={(e) => setKataKunci(e.target.value)}
                placeholder="Cari nama, email, NIM, departemen…"
                aria-label="Cari pengguna"
                className="min-h-11 pl-9"
              />
            </div>

            <select
              value={filterPeran}
              onChange={(e) => setFilterPeran(e.target.value)}
              aria-label="Saring berdasarkan peran"
              className="min-h-11 rounded-lg border border-input bg-background px-3 text-sm text-foreground"
            >
              <option value="semua">Semua Peran</option>
              {DAFTAR_PERAN_DENGAN_FUNGSI.map((p) => (
                <option key={p.peran} value={p.peran}>
                  {p.label}
                </option>
              ))}
            </select>

            <select
              value={filterStatus}
              onChange={(e) =>
                setFilterStatus(
                  e.target.value as "semua" | "aktif" | "nonaktif",
                )
              }
              aria-label="Saring berdasarkan status akun"
              className="min-h-11 rounded-lg border border-input bg-background px-3 text-sm text-foreground"
            >
              <option value="semua">Semua Status</option>
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </select>
          </div>

          {daftarTersaring.length === 0 ? (
            <div className="rounded-lg border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
              Tidak ada pengguna yang cocok dengan pencarian atau filter saat ini.
            </div>
          ) : (
            <div className="space-y-3">
              {/* Tampilan Kartu Mobile & Ringkas (< md) */}
              <div className="grid grid-cols-1 gap-3 md:hidden">
                {daftarTersaring.map((item) => {
                  const diriSendiri = item.id === adminSaatIniId;
                  return (
                    <div
                      key={item.id}
                      className="space-y-3 rounded-xl border border-border bg-card p-4 text-sm"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">
                            {item.nama}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            {item.email}
                          </p>
                        </div>
                        <Badge variant={item.aktif ? "secondary" : "outline"}>
                          {item.aktif ? "Aktif" : "Nonaktif"}
                        </Badge>
                      </div>

                      <div className="flex flex-wrap gap-1.5 text-xs">
                        <Badge variant="outline">{labelPeran(item.peran)}</Badge>
                        {item.departemenNama ? (
                          <Badge variant="outline">{item.departemenNama}</Badge>
                        ) : null}
                        {item.nim ? (
                          <span className="text-muted-foreground">
                            NIM/ID: {item.nim}
                          </span>
                        ) : null}
                      </div>

                      <div className="flex flex-wrap gap-2 pt-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={sedangProses}
                          onClick={() => bukaEdit(item)}
                          className="min-h-11 flex-1 gap-1.5"
                        >
                          <Pencil className="size-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          type="button"
                          variant={item.aktif ? "outline" : "secondary"}
                          size="sm"
                          disabled={sedangProses || diriSendiri}
                          onClick={() => toggleStatus(item)}
                          className="min-h-11 flex-1 gap-1.5"
                        >
                          {item.aktif ? (
                            <>
                              <UserX className="size-3.5" aria-hidden="true" />
                              Nonaktifkan
                            </>
                          ) : (
                            <>
                              <UserCheck className="size-3.5" aria-hidden="true" />
                              Aktifkan
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Tampilan Tabel Desktop (>= md) */}
              <div className="hidden overflow-x-auto rounded-lg border border-border md:block">
                <table className="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/75 text-xs text-foreground">
                      <th className="px-3 py-2.5 font-semibold">Nama & Email</th>
                      <th className="px-3 py-2.5 font-semibold">Peran</th>
                      <th className="px-3 py-2.5 font-semibold">
                        Departemen / Prodi
                      </th>
                      <th className="px-3 py-2.5 font-semibold">NIM / No. HP</th>
                      <th className="px-3 py-2.5 font-semibold">Status</th>
                      <th className="px-3 py-2.5 text-right font-semibold">
                        Aksi
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {daftarTersaring.map((item) => {
                      const diriSendiri = item.id === adminSaatIniId;
                      return (
                        <tr key={item.id} className="hover:bg-muted/20">
                          <td className="px-3 py-3">
                            <p className="font-medium text-foreground">
                              {item.nama}
                              {diriSendiri ? (
                                <span className="ml-1.5 text-xs text-muted-foreground">
                                  (Anda)
                                </span>
                              ) : null}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {item.email}
                            </p>
                          </td>
                          <td className="px-3 py-3">
                            <Badge variant="outline">
                              {labelPeran(item.peran)}
                            </Badge>
                          </td>
                          <td className="px-3 py-3 text-xs">
                            <p className="text-foreground">
                              {item.departemenNama ?? "-"}
                            </p>
                            <p className="text-muted-foreground">
                              {item.prodi ?? "-"}
                            </p>
                          </td>
                          <td className="px-3 py-3 text-xs">
                            <p className="text-foreground">{item.nim ?? "-"}</p>
                            <p className="text-muted-foreground">
                              {item.no_hp ?? "-"}
                            </p>
                          </td>
                          <td className="px-3 py-3">
                            <Badge
                              variant={item.aktif ? "secondary" : "outline"}
                            >
                              {item.aktif ? "Aktif" : "Nonaktif"}
                            </Badge>
                          </td>
                          <td className="px-3 py-3 text-right">
                            <div className="inline-flex items-center gap-2">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                disabled={sedangProses}
                                onClick={() => bukaEdit(item)}
                                className="min-h-11 gap-1.5 text-xs"
                              >
                                <Pencil className="size-3.5" aria-hidden="true" />
                                Edit
                              </Button>
                              <Button
                                type="button"
                                variant="outline"
                                size="sm"
                                disabled={sedangProses || diriSendiri}
                                onClick={() => toggleStatus(item)}
                                title={
                                  diriSendiri
                                    ? "Anda tidak dapat menonaktifkan akun sendiri"
                                    : undefined
                                }
                                className="min-h-11 gap-1.5 text-xs"
                              >
                                {item.aktif ? (
                                  <>
                                    <UserX
                                      className="size-3.5"
                                      aria-hidden="true"
                                    />
                                    Nonaktifkan
                                  </>
                                ) : (
                                  <>
                                    <UserCheck
                                      className="size-3.5"
                                      aria-hidden="true"
                                    />
                                    Aktifkan
                                  </>
                                )}
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog Tambah / Edit User */}
      <Dialog open={dialogTerbuka} onOpenChange={setDialogTerbuka}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {modeDialog === "tambah"
                ? "Tambah User Baru"
                : "Edit Data & Peran User"}
            </DialogTitle>
            <DialogDescription>
              {modeDialog === "tambah"
                ? `Akun baru langsung aktif dengan kata sandi bawaan "${KATA_SANDI_DEFAULT_BARU}".`
                : "Perbarui identitas atau ubah peran pengguna sesuai kebutuhan."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={simpanForm} className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="usr-nama">Nama Lengkap</Label>
                <Input
                  id="usr-nama"
                  value={form.nama}
                  onChange={(e) => setForm({ ...form, nama: e.target.value })}
                  placeholder="Contoh: Siti Aminah"
                  className="min-h-11"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="usr-email">Email</Label>
                <Input
                  id="usr-email"
                  type="email"
                  disabled={modeDialog === "edit"}
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="nama@himtekbi.org"
                  className="min-h-11"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="usr-peran">Peran</Label>
                <select
                  id="usr-peran"
                  value={form.peran}
                  onChange={(e) =>
                    setForm({ ...form, peran: e.target.value as PeranAnggota })
                  }
                  className="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground"
                >
                  {DAFTAR_PERAN_DENGAN_FUNGSI.map((p) => (
                    <option key={p.peran} value={p.peran}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              {infoPeranTerpilih.perluDepartemen ? (
                <div className="space-y-1.5">
                  <Label htmlFor="usr-dept">Departemen</Label>
                  <select
                    id="usr-dept"
                    value={form.departemen_id}
                    onChange={(e) =>
                      setForm({ ...form, departemen_id: e.target.value })
                    }
                    className="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground"
                  >
                    {daftarDepartemen.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.nama}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <Label htmlFor="usr-nim">NIM / NUPTK</Label>
                  <Input
                    id="usr-nim"
                    value={form.nim}
                    onChange={(e) => setForm({ ...form, nim: e.target.value })}
                    placeholder="Opsional"
                    className="min-h-11"
                  />
                </div>
              )}

              {infoPeranTerpilih.perluDepartemen ? (
                <div className="space-y-1.5">
                  <Label htmlFor="usr-nim-koord">NIM</Label>
                  <Input
                    id="usr-nim-koord"
                    value={form.nim}
                    onChange={(e) => setForm({ ...form, nim: e.target.value })}
                    placeholder="Contoh: 24020900001"
                    className="min-h-11"
                  />
                </div>
              ) : null}

              <div className="space-y-1.5">
                <Label htmlFor="usr-prodi">Program Studi</Label>
                <Input
                  id="usr-prodi"
                  value={form.prodi}
                  onChange={(e) => setForm({ ...form, prodi: e.target.value })}
                  placeholder="Contoh: Sistem Informasi"
                  className="min-h-11"
                />
              </div>

              <div
                className={
                  infoPeranTerpilih.perluDepartemen
                    ? "space-y-1.5 sm:col-span-2"
                    : "space-y-1.5"
                }
              >
                <Label htmlFor="usr-hp">Nomor HP / WhatsApp</Label>
                <Input
                  id="usr-hp"
                  value={form.no_hp}
                  onChange={(e) => setForm({ ...form, no_hp: e.target.value })}
                  placeholder="08xxxxxxxxxx"
                  className="min-h-11"
                />
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-lg border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
              <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
              <div>
                <p className="font-semibold text-foreground">
                  Fungsi Peran {infoPeranTerpilih.label}:
                </p>
                <p className="mt-0.5 leading-relaxed">
                  {infoPeranTerpilih.fungsi}
                </p>
              </div>
            </div>

            {galatForm ? (
              <p role="alert" className="text-xs font-medium text-destructive">
                {galatForm}
              </p>
            ) : null}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setDialogTerbuka(false)}
                className="min-h-11"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={sedangProses}
                className="min-h-11"
              >
                {sedangProses
                  ? "Menyimpan..."
                  : modeDialog === "tambah"
                    ? "Buat Akun User"
                    : "Simpan Perubahan"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
