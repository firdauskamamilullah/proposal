import type { Metadata } from "next";
import { Suspense } from "react";
import { DashboardDepartemen } from "@/components/dashboard/dashboard-departemen";
import { wajibLogin } from "@/lib/auth/sesi";
import { labelPeran } from "@/lib/auth/skema";
import { ambilDataDashboard } from "@/lib/data/proker";

export const metadata: Metadata = {
  title: "Dashboard Departemen — HIMTEKBI Workspace",
  description: "Daftar program kerja, status proposal, dan ringkasan departemen.",
};

async function KontenDashboard() {
  const sesi = await wajibLogin();
  const { daftarProker, ringkasan, daftarMitra } = await ambilDataDashboard(sesi);

  return (
    <DashboardDepartemen
      namaPengguna={sesi.nama}
      departemenNama={sesi.departemenNama ?? labelPeran(sesi.peran)}
      daftarProker={daftarProker}
      ringkasan={ringkasan}
      daftarMitra={daftarMitra}
    />
  );
}

export default function HalamanDashboard() {
  return (
    <Suspense
      fallback={
        <div className="space-y-6">
          <div className="h-12 w-64 animate-pulse rounded-lg bg-muted" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-xl bg-muted" />
            ))}
          </div>
          <div className="h-64 animate-pulse rounded-xl bg-muted" />
        </div>
      }
    >
      <KontenDashboard />
    </Suspense>
  );
}
