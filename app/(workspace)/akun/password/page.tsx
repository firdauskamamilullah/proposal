import type { Metadata } from "next";
import { Suspense } from "react";
import { FormUbahPassword } from "@/components/akun/form-ubah-password";
import { wajibLogin } from "@/lib/auth/sesi";

export const metadata: Metadata = {
  title: "Ubah Kata Sandi — HIMTEKBI Workspace",
  description: "Ubah kata sandi akun HIMTEKBI Workspace Anda.",
};

async function KontenUbahPassword() {
  const sesi = await wajibLogin();
  return (
    <FormUbahPassword
      nama={sesi.nama}
      email={sesi.email}
      modeDemo={sesi.modeDemo}
    />
  );
}

export default function HalamanUbahPassword() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-xl space-y-4">
          <div className="h-10 w-52 animate-pulse rounded-lg bg-muted" />
          <div className="h-72 animate-pulse rounded-xl bg-muted" />
        </div>
      }
    >
      <KontenUbahPassword />
    </Suspense>
  );
}
