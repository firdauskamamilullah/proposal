"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail } from "lucide-react";
import Link from "next/link";
import { useActionState, useState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { aksiLogin, type HasilAksiAuth } from "@/app/actions/auth";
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
  AKUN_DEMO_CONTOH,
  labelPeran,
  loginSkema,
  type InputLogin,
} from "@/lib/auth/skema";

interface FormLoginProps {
  modeDemoTersedia: boolean;
}

export function FormLogin({ modeDemoTersedia }: FormLoginProps) {
  const [lihatSandi, setLihatSandi] = useState(false);
  const [statusServer, jalankanAksi] = useActionState<HasilAksiAuth | null, FormData>(
    aksiLogin,
    null,
  );
  const [sedangKirim, mulaiTransisi] = useTransition();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<InputLogin>({
    resolver: zodResolver(loginSkema),
    defaultValues: {
      email: "",
      kataSandi: "",
    },
  });

  const kirimForm = handleSubmit((nilai) => {
    const fd = new FormData();
    fd.set("email", nilai.email);
    fd.set("kataSandi", nilai.kataSandi);
    mulaiTransisi(() => {
      jalankanAksi(fd);
    });
  });

  const isiAkunDemo = (email: string) => {
    setValue("email", email, { shouldValidate: true });
    setValue("kataSandi", "demo1234", { shouldValidate: true });
  };

  return (
    <Card className="w-full max-w-md border-border bg-card/95 shadow-lg backdrop-blur-sm">
      <CardHeader className="space-y-2 pb-2">
        <div className="flex items-center justify-between gap-2">
          <Badge variant="secondary">HIMTEKBI Workspace</Badge>
          {modeDemoTersedia ? (
            <Badge variant="outline">Mode Pratinjau Lokal</Badge>
          ) : null}
        </div>
        <CardTitle className="text-2xl font-semibold tracking-tight">
          Masuk ke Akun Anda
        </CardTitle>
        <CardDescription>
          Gunakan email dan kata sandi yang didaftarkan oleh admin HIMTEKBI.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5 pt-2">
        {modeDemoTersedia ? (
          <div className="rounded-lg border border-border bg-accent/60 p-3 text-xs text-accent-foreground">
            <p className="font-medium">Proyek Supabase belum terhubung (.env.local)</p>
            <p className="mt-1 text-muted-foreground">
              Anda dapat mencoba alur aplikasi memakai salah satu akun contoh di bawah.
            </p>
          </div>
        ) : null}

        {statusServer && !statusServer.sukses ? (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>{statusServer.pesan}</span>
          </div>
        ) : null}

        <form onSubmit={kirimForm} noValidate className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="nama@himtekbi.org"
                aria-invalid={Boolean(errors.email)}
                className="min-h-11 pl-9"
                {...register("email")}
              />
            </div>
            {errors.email ? (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            ) : null}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="kataSandi">Kata Sandi</Label>
              <Link
                href="/lupa-password"
                className="inline-flex min-h-11 items-center text-xs font-medium text-primary underline-offset-4 hover:underline"
              >
                Lupa kata sandi?
              </Link>
            </div>
            <div className="relative">
              <Lock
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="kataSandi"
                type={lihatSandi ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Minimal 6 karakter"
                aria-invalid={Boolean(errors.kataSandi)}
                className="min-h-11 pr-11 pl-9"
                {...register("kataSandi")}
              />
              <button
                type="button"
                onClick={() => setLihatSandi((v) => !v)}
                aria-label={lihatSandi ? "Sembunyikan kata sandi" : "Lihat kata sandi"}
                className="absolute top-1/2 right-1 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {lihatSandi ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {errors.kataSandi ? (
              <p className="text-xs text-destructive">{errors.kataSandi.message}</p>
            ) : null}
          </div>

          <Button
            type="submit"
            disabled={sedangKirim}
            className="min-h-11 w-full text-sm font-medium"
          >
            {sedangKirim ? "Memeriksa akun..." : "Masuk"}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </form>

        {modeDemoTersedia ? (
          <div className="space-y-2.5 border-t border-border pt-4">
            <p className="text-xs font-medium text-muted-foreground">
              Pilih cepat akun contoh (untuk uji coba):
            </p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {AKUN_DEMO_CONTOH.map((akun) => (
                <button
                  key={akun.email}
                  type="button"
                  onClick={() => isiAkunDemo(akun.email)}
                  className="flex min-h-11 flex-col items-start justify-center rounded-lg border border-border bg-muted/40 px-3 py-2 text-left text-xs transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span className="font-semibold text-foreground">{akun.nama}</span>
                  <span className="text-muted-foreground">
                    {labelPeran(akun.peran)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
