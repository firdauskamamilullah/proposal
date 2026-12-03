import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FormLogin } from "@/components/auth/form-login";
import { apakahSupabaseTerkonfigurasi } from "@/lib/supabase/env";

export const metadata: Metadata = {
  title: "Masuk — HIMTEKBI Workspace",
  description: "Halaman masuk koordinator departemen dan pengurus HIMTEKBI.",
};

export default function HalamanLogin() {
  const modeDemoTersedia =
    !apakahSupabaseTerkonfigurasi() && process.env.NODE_ENV !== "production";

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center overflow-hidden px-4 py-8">
      {/* Latar belakang foto bersama himpunan dengan blur ringan agar tetap terlihat jelas */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <Image
          src="/images/foto-himpunan.jpg"
          alt=""
          fill
          priority
          sizes="100vw"
          className="scale-[1.02] object-cover object-center blur-[3px]"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-background/70 via-background/35 to-background/70" />
      </div>

      <div className="mb-6 flex flex-col items-center text-center">
        <div className="size-20 overflow-hidden rounded-full bg-card shadow-sm">
          <Image
            src="/images/logo-himtekbi.png"
            alt="Logo HIMTEKBI"
            width={80}
            height={80}
            priority
            className="size-full scale-[1.03] object-cover object-top"
          />
        </div>
        <h1 className="mt-3 text-xl font-semibold tracking-tight text-foreground">
          HIMTEKBI Workspace
        </h1>
        <p className="mt-1 text-sm font-medium text-foreground/85">
          Sistem Pengelolaan Proposal dan Kegiatan Himpunan
        </p>
      </div>

      <FormLogin modeDemoTersedia={modeDemoTersedia} />

      <p className="mt-6 text-center text-xs font-medium text-foreground/80">
        Tidak ada pendaftaran mandiri. Hubungi admin HIMTEKBI bila belum memiliki akun.{" "}
        <Link href="/demo" className="underline underline-offset-4 hover:text-foreground">
          Lihat pratinjau UI
        </Link>
      </p>
    </main>
  );
}
