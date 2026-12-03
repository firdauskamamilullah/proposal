import type { Metadata } from "next";
import { FormLupaPassword } from "@/components/auth/form-lupa-password";

export const metadata: Metadata = {
  title: "Lupa Kata Sandi — HIMTEKBI Workspace",
  description: "Atur ulang kata sandi akun HIMTEKBI Workspace.",
};

export default function HalamanLupaPassword() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-background px-4 py-8">
      <FormLupaPassword />
    </main>
  );
}
