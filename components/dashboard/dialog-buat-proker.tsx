"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Plus } from "lucide-react";
import { useActionState, useState, useTransition } from "react";
import { useForm, useWatch } from "react-hook-form";
import { aksiBuatProker, type HasilBuatProker } from "@/app/actions/proker";
import { Button } from "@/components/ui/button";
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
import type { OrganisasiMitra } from "@/lib/types/database";
import { JENIS_KEGIATAN, kegiatanSkema } from "@/lib/validators/skema";
import type { z } from "zod";

type FormBuatProker = z.input<typeof kegiatanSkema>;

interface DialogBuatProkerProps {
  departemenNama: string;
  daftarMitra: OrganisasiMitra[];
}

export function DialogBuatProker({
  departemenNama,
  daftarMitra,
}: DialogBuatProkerProps) {
  const [terbuka, setTerbuka] = useState(false);
  const [statusServer, jalankanAksi] = useActionState<
    HasilBuatProker | null,
    FormData
  >(aksiBuatProker, null);
  const [sedangKirim, mulaiTransisi] = useTransition();

  const {
    register,
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<FormBuatProker>({
    resolver: zodResolver(kegiatanSkema),
    defaultValues: {
      nama: "",
      tema: "",
      jenis: "Seminar/Webinar",
      kerja_sama: false,
      mitra_id: null,
      target_peserta: 0,
      periode: "2026/2027",
    },
  });

  const kerjaSama = useWatch({ control, name: "kerja_sama" });
  const mitraId = useWatch({ control, name: "mitra_id" });

  const kirim = handleSubmit((nilai) => {
    const fd = new FormData();
    fd.set("nama", nilai.nama);
    fd.set("tema", nilai.tema);
    fd.set("jenis", nilai.jenis);
    fd.set("kerja_sama", nilai.kerja_sama ? "ya" : "tidak");
    fd.set("mitra_id", nilai.mitra_id ?? "");
    fd.set("target_peserta", String(nilai.target_peserta ?? 0));
    fd.set("periode", nilai.periode ?? "2026/2027");

    mulaiTransisi(() => {
      jalankanAksi(fd);
    });
  });

  const bukaDialog = () => {
    reset();
    setTerbuka(true);
  };

  return (
    <>
      <Button
        type="button"
        onClick={bukaDialog}
        className="min-h-11 gap-2 px-4 text-sm font-medium"
      >
        <Plus className="size-4" aria-hidden="true" />
        Buat Proker
      </Button>

      <Dialog open={terbuka} onOpenChange={setTerbuka}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Buat Proker Baru</DialogTitle>
            <DialogDescription>
              Proker dibuat sebagai <strong>Draft</strong> untuk{" "}
              <span className="font-medium text-foreground">{departemenNama}</span>.
              Anda akan diarahkan ke wizard proposal 10 tahap.
            </DialogDescription>
          </DialogHeader>

          {statusServer && !statusServer.sukses ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-xs text-destructive"
            >
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              <span>{statusServer.pesan}</span>
            </div>
          ) : null}

          <form onSubmit={kirim} noValidate className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="buat-nama">Nama Kegiatan</Label>
              <Input
                id="buat-nama"
                placeholder="Contoh: Tech to School 2026"
                aria-invalid={Boolean(errors.nama)}
                className="min-h-11"
                {...register("nama")}
              />
              {errors.nama ? (
                <p className="text-xs text-destructive">{errors.nama.message}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="buat-tema">Tema Kegiatan</Label>
              <Input
                id="buat-tema"
                placeholder="Contoh: Membangun Literasi Digital Pelajar"
                aria-invalid={Boolean(errors.tema)}
                className="min-h-11"
                {...register("tema")}
              />
              {errors.tema ? (
                <p className="text-xs text-destructive">{errors.tema.message}</p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="buat-jenis">Jenis Kegiatan</Label>
                <select
                  id="buat-jenis"
                  className="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  {...register("jenis")}
                >
                  {JENIS_KEGIATAN.map((j) => (
                    <option key={j} value={j}>
                      {j}
                    </option>
                  ))}
                </select>
                {errors.jenis ? (
                  <p className="text-xs text-destructive">{errors.jenis.message}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="buat-peserta">Perkiraan Peserta</Label>
                <Input
                  id="buat-peserta"
                  type="number"
                  min={0}
                  aria-invalid={Boolean(errors.target_peserta)}
                  className="min-h-11"
                  {...register("target_peserta", { valueAsNumber: true })}
                />
                {errors.target_peserta ? (
                  <p className="text-xs text-destructive">
                    {errors.target_peserta.message}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-2">
              <Label>Kegiatan Kerja Sama</Label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setValue("kerja_sama", false, { shouldValidate: true });
                    setValue("mitra_id", null, { shouldValidate: true });
                  }}
                  className={`min-h-11 rounded-lg border px-3 text-sm font-medium transition-colors ${
                    !kerjaSama
                      ? "border-primary bg-accent text-accent-foreground"
                      : "border-border bg-background text-muted-foreground hover:bg-muted"
                  }`}
                >
                  Tidak (Mandiri)
                </button>
                <button
                  type="button"
                  onClick={() => setValue("kerja_sama", true, { shouldValidate: true })}
                  className={`min-h-11 rounded-lg border px-3 text-sm font-medium transition-colors ${
                    kerjaSama
                      ? "border-primary bg-accent text-accent-foreground"
                      : "border-border bg-background text-muted-foreground hover:bg-muted"
                  }`}
                >
                  Ya (Kerja Sama)
                </button>
              </div>
            </div>

            {kerjaSama ? (
              <div className="space-y-1.5">
                <Label htmlFor="buat-mitra">Organisasi Mitra</Label>
                <select
                  id="buat-mitra"
                  aria-invalid={Boolean(errors.mitra_id)}
                  className="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
                  value={mitraId ?? ""}
                  onChange={(e) =>
                    setValue(
                      "mitra_id",
                      e.target.value ? e.target.value : null,
                      { shouldValidate: true },
                    )
                  }
                >
                  <option value="">-- Pilih organisasi mitra --</option>
                  {daftarMitra.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nama}
                    </option>
                  ))}
                </select>
                {errors.mitra_id ? (
                  <p className="text-xs text-destructive">
                    {errors.mitra_id.message}
                  </p>
                ) : null}
              </div>
            ) : null}

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setTerbuka(false)}
                className="min-h-11"
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={sedangKirim}
                className="min-h-11"
              >
                {sedangKirim ? "Menyimpan..." : "Simpan & Buka Wizard"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
