import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PanelManajemenUser } from "@/components/admin/panel-manajemen-user";
import { wajibLogin } from "@/lib/auth/sesi";
import { ambilDaftarPengguna } from "@/lib/data/pengguna";

export const metadata: Metadata = {
  title: "Manajemen User — HIMTEKBI Workspace",
  description: "Kelola akun pengguna, peran, dan status aktif anggota HIMTEKBI.",
};

async function KontenManajemenUser() {
  const sesi = await wajibLogin();
  if (sesi.peran !== "admin") {
    redirect("/dashboard");
  }

  const data = await ambilDaftarPengguna(sesi);
  if (!data) {
    redirect("/dashboard");
  }

  return (
    <PanelManajemenUser
      adminSaatIniId={sesi.anggotaId}
      daftarAnggota={data.daftarAnggota}
      daftarDepartemen={data.daftarDepartemen}
    />
  );
}

export default function HalamanManajemenUser() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <div className="h-12 w-64 animate-pulse rounded-lg bg-muted" />
          <div className="h-64 animate-pulse rounded-xl bg-muted" />
        </div>
      }
    >
      <KontenManajemenUser />
    </Suspense>
  );
}
