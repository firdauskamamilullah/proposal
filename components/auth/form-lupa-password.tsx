"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import Link from "next/link";
import { useActionState, useTransition } from "react";
import { useForm } from "react-hook-form";
import { aksiLupaPassword, type HasilAksiAuth } from "@/app/actions/auth";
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
import { lupaPasswordSkema, type InputLupaPassword } from "@/lib/auth/skema";

export function FormLupaPassword() {
  const [statusServer, jalankanAksi] = useActionState<HasilAksiAuth | null, FormData>(
    aksiLupaPassword,
    null,
  );
  const [sedangKirim, mulaiTransisi] = useTransition();

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<InputLupaPassword>({
    resolver: zodResolver(lupaPasswordSkema),
    defaultValues: { email: "" },
  });

  const kirimForm = handleSubmit((nilai) => {
    const fd = new FormData();
    fd.set("email", nilai.email);
    mulaiTransisi(() => {
      jalankanAksi(fd);
    });
  });

  return (
    <Card className="w-full max-w-md border-border shadow-sm">
      <CardHeader className="space-y-1.5">
        <CardTitle className="text-2xl font-semibold tracking-tight">
          Lupa Kata Sandi
        </CardTitle>
        <CardDescription>
          Masukkan alamat email terdaftar untuk menerima tautan pengaturan ulang kata sandi.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {statusServer ? (
          <div
            role={statusServer.sukses ? "status" : "alert"}
            className={`flex items-start gap-2.5 rounded-lg border p-3 text-sm ${
              statusServer.sukses
                ? "border-border bg-accent text-accent-foreground"
                : "border-destructive/30 bg-destructive/10 text-destructive"
            }`}
          >
            {statusServer.sukses ? (
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            ) : (
              <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            )}
            <span>{statusServer.pesan}</span>
          </div>
        ) : null}

        <form onSubmit={kirimForm} noValidate className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email-reset">Email Terdaftar</Label>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                id="email-reset"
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

          <Button
            type="submit"
            disabled={sedangKirim}
            className="min-h-11 w-full text-sm font-medium"
          >
            {sedangKirim ? "Mengirim tautan..." : "Kirim Tautan Atur Ulang"}
          </Button>
        </form>

        <div className="pt-2">
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke halaman masuk
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
