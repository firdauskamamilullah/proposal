import { Suspense, type ReactNode } from "react";
import { KerangkaWorkspace } from "@/components/layout/kerangka-workspace";
import { wajibLogin } from "@/lib/auth/sesi";
import { ambilNotifikasiPengguna } from "@/lib/data/detail";

async function PengisiKerangka({ children }: { children: ReactNode }) {
  const sesi = await wajibLogin();
  const notifikasi = await ambilNotifikasiPengguna(sesi);
  const tampilkanSimulasiDev = process.env.NODE_ENV !== "production";

  return (
    <KerangkaWorkspace
      sesi={sesi}
      tampilkanSimulasiDev={tampilkanSimulasiDev}
      notifikasi={notifikasi}
    >
      {children}
    </KerangkaWorkspace>
  );
}

export default function LayoutWorkspace({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh items-center justify-center bg-background text-sm text-muted-foreground">
          Memuat ruang kerja HIMTEKBI...
        </div>
      }
    >
      <PengisiKerangka>{children}</PengisiKerangka>
    </Suspense>
  );
}
