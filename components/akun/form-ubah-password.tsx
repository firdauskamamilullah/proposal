"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Eye, EyeOff, KeyRound, Lock } from "lucide-react";
import { useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { aksiUbahKataSandi } from "@/app/actions/pengguna";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  KATA_SANDI_DEFAULT_BARU,
  ubahKataSandiSkema,
  type InputUbahKataSandi,
} from "@/lib/validators/pengguna";

interface FormUbahPasswordProps {
  nama: string;
  email: string;
  modeDemo: boolean;
}

export function FormUbahPassword({
  nama,
  email,
  modeDemo,
}: FormUbahPasswordProps) {
  const [lihatLama, setLihatLama] = useState(false);
  const [lihatBaru, setLihatBaru] = useState(false);
  const [lihatKonfirmasi, setLihatKonfirmasi] = useState(false);
  const [sedangSimpan, mulaiTransisi] = useTransition();
  const [hasilServer, setHasilServer] = useState<{
    sukses: boolean;
    pesan: string;
  } | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<InputUbahKataSandi>({
    resolver: zodResolver(ubahKataSandiSkema),
    defaultValues: {
      kataSandiLama: "",
      kataSandiBaru: "",
      konfirmasiKataSandi: "",
    },
  });

  const kirimForm = handleSubmit((nilai) => {
    setHasilServer(null);
    mulaiTransisi(async () => {
      const hasil = await aksiUbahKataSandi(nilai);
      setHasilServer(hasil);
      if (hasil.sukses) {
        reset();
      }
    });
  });

  return (
    <div className="w-full space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Ubah Kata Sandi
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Perbarui kata sandi akun Anda secara mandiri untuk menjaga keamanan akses.
        </p>
      </div>

      <Card>
        <CardHeader className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyRound className="size-4 text-primary" aria-hidden="true" />
              Keamanan Akun
            </CardTitle>
            {modeDemo ? (
              <Badge variant="outline">Mode Pratinjau Lokal</Badge>
            ) : null}
          </div>
          <CardDescription>
            Masuk sebagai <strong className="text-foreground">{nama}</strong> ({email}).
            Jika akun Anda baru dibuat oleh admin, kata sandi awal adalah{" "}
            <code className="rounded bg-muted px-1 py-0.5 font-mono text-foreground">
              {KATA_SANDI_DEFAULT_BARU}
            </code>
            .
          </CardDescription>
        </CardHeader>

        <CardContent>
          <form onSubmit={kirimForm} className="space-y-4">
            {hasilServer ? (
              <div
                role={hasilServer.sukses ? "status" : "alert"}
                className={`flex items-start gap-2.5 rounded-lg border p-3 text-sm ${
                  hasilServer.sukses
                    ? "border-primary/30 bg-accent text-accent-foreground"
                    : "border-destructive/30 bg-destructive/10 text-destructive"
                }`}
              >
                <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{hasilServer.pesan}</span>
              </div>
            ) : null}

            <div className="space-y-1.5">
              <Label htmlFor="sandi-lama">Kata Sandi Saat Ini</Label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="sandi-lama"
                  type={lihatLama ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi saat ini"
                  className="min-h-11 pr-11 pl-9"
                  {...register("kataSandiLama")}
                />
                <button
                  type="button"
                  onClick={() => setLihatLama((v) => !v)}
                  aria-label={lihatLama ? "Sembunyikan sandi" : "Tampilkan sandi"}
                  className="absolute top-1/2 right-1 flex size-10 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                >
                  {lihatLama ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.kataSandiLama ? (
                <p className="text-xs font-medium text-destructive">
                  {errors.kataSandiLama.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sandi-baru">Kata Sandi Baru</Label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="sandi-baru"
                  type={lihatBaru ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Minimal 6 karakter"
                  className="min-h-11 pr-11 pl-9"
                  {...register("kataSandiBaru")}
                />
                <button
                  type="button"
                  onClick={() => setLihatBaru((v) => !v)}
                  aria-label={lihatBaru ? "Sembunyikan sandi" : "Tampilkan sandi"}
                  className="absolute top-1/2 right-1 flex size-10 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                >
                  {lihatBaru ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.kataSandiBaru ? (
                <p className="text-xs font-medium text-destructive">
                  {errors.kataSandiBaru.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sandi-konfirmasi">Ulangi Kata Sandi Baru</Label>
              <div className="relative">
                <Lock
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Input
                  id="sandi-konfirmasi"
                  type={lihatKonfirmasi ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Ketik ulang kata sandi baru"
                  className="min-h-11 pr-11 pl-9"
                  {...register("konfirmasiKataSandi")}
                />
                <button
                  type="button"
                  onClick={() => setLihatKonfirmasi((v) => !v)}
                  aria-label={
                    lihatKonfirmasi ? "Sembunyikan sandi" : "Tampilkan sandi"
                  }
                  className="absolute top-1/2 right-1 flex size-10 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
                >
                  {lihatKonfirmasi ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
              {errors.konfirmasiKataSandi ? (
                <p className="text-xs font-medium text-destructive">
                  {errors.konfirmasiKataSandi.message}
                </p>
              ) : null}
            </div>

            <Button
              type="submit"
              disabled={sedangSimpan}
              className="min-h-11 w-full sm:w-auto"
            >
              {sedangSimpan ? "Menyimpan..." : "Simpan Kata Sandi Baru"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
