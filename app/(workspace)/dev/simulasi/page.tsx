import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PanelSimulasi } from "@/components/dev/panel-simulasi";
import { wajibLogin } from "@/lib/auth/sesi";
import { ambilDaftarProkerSimulasi } from "@/lib/data/detail";

export const metadata: Metadata = {
  title: "Panel Simulasi Dev — HIMTEKBI Workspace",
};

async function KontenSimulasi() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }
  await wajibLogin();
  const daftarProker = await ambilDaftarProkerSimulasi();
  return <PanelSimulasi daftarProker={daftarProker} />;
}

export default function HalamanSimulasiDev() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <Suspense fallback={<div className="h-64 animate-pulse rounded-xl bg-muted" />}>
      <KontenSimulasi />
    </Suspense>
  );
}
