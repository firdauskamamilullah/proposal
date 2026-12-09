"use client";

import {
  Bell,
  CheckCheck,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  FlaskConical,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Users,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type ReactNode } from "react";
import { aksiLogout } from "@/app/actions/auth";
import { aksiTandaiNotifikasiDibaca } from "@/app/actions/detail";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { labelPeran, type SesiPengguna } from "@/lib/auth/skema";
import { formatTanggalPendek } from "@/lib/format/indonesia";
import type { Notifikasi } from "@/lib/types/database";

interface KerangkaWorkspaceProps {
  sesi: SesiPengguna;
  tampilkanSimulasiDev: boolean;
  notifikasi: Notifikasi[];
  children: ReactNode;
}

function labelJenisNotifikasi(jenis: Notifikasi["jenis"]): string {
  switch (jenis) {
    case "revisi_diminta":
      return "Revisi Diminta";
    case "dokumen_diajukan":
      return "Dokumen Diajukan";
    case "disetujui":
      return "Disetujui";
  }
}

export function KerangkaWorkspace({
  sesi,
  tampilkanSimulasiDev,
  notifikasi,
  children,
}: KerangkaWorkspaceProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuTerbuka, setMenuTerbuka] = useState(false);
  const [sidebarCiut, setSidebarCiut] = useState(false);
  const [loncengTerbuka, setLoncengTerbuka] = useState(false);
  const [, mulaiTransisi] = useTransition();
  const panelLoncengRef = useRef<HTMLDivElement | null>(null);

  const belumDibaca = notifikasi.filter((n) => !n.dibaca).length;

  useEffect(() => {
    if (!loncengTerbuka) return;
    const klikLuar = (e: PointerEvent) => {
      if (!panelLoncengRef.current?.contains(e.target as Node)) {
        setLoncengTerbuka(false);
      }
    };
    const tekanEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLoncengTerbuka(false);
    };
    document.addEventListener("pointerdown", klikLuar);
    document.addEventListener("keydown", tekanEscape);
    return () => {
      document.removeEventListener("pointerdown", klikLuar);
      document.removeEventListener("keydown", tekanEscape);
    };
  }, [loncengTerbuka]);

  const itemNavigasi = [
    {
      href: "/dashboard",
      label: "Dashboard",
      ikon: LayoutDashboard,
    },
    ...(sesi.peran === "admin"
      ? [
          {
            href: "/admin/pengguna",
            label: "Manajemen User",
            ikon: Users,
          },
        ]
      : []),
    ...(tampilkanSimulasiDev
      ? [
          {
            href: "/dev/simulasi",
            label: "Simulasi Dev",
            ikon: FlaskConical,
          },
        ]
      : []),
  ];

  const inisialPengguna = sesi.nama
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((bagian) => bagian[0]?.toUpperCase() ?? "")
    .join("");

  const bukaNotifikasi = (n: Notifikasi) => {
    setLoncengTerbuka(false);
    if (!n.dibaca) {
      mulaiTransisi(async () => {
        await aksiTandaiNotifikasiDibaca(n.id);
        router.refresh();
      });
    }
    if (n.kegiatan_id) {
      router.push(`/proker/${n.kegiatan_id}`);
    }
  };

  const tandaiSemua = () => {
    mulaiTransisi(async () => {
      await aksiTandaiNotifikasiDibaca();
      router.refresh();
    });
  };

  const kelasTautanSidebar = (aktif: boolean, ciut: boolean) =>
    `group flex min-h-11 w-full items-center rounded-xl text-sm font-medium transition-all ${
      ciut ? "justify-center px-0" : "justify-between gap-2.5 px-3 py-2"
    } ${
      aktif
        ? "bg-sidebar-primary font-semibold text-sidebar-primary-foreground shadow-sm"
        : "text-muted-foreground hover:bg-muted/80 hover:text-sidebar-foreground"
    }`;

  const renderIsiItemSidebar = (
    Ikon: typeof LayoutDashboard,
    label: string,
    aktif: boolean,
    ciut: boolean,
  ) => (
    <>
      <span className="flex min-w-0 items-center gap-3">
        <span
          className={`flex size-7 shrink-0 items-center justify-center rounded-lg border transition-colors ${
            aktif
              ? "border-sidebar-primary-foreground/30 bg-sidebar-primary-foreground/10 text-sidebar-primary-foreground"
              : "border-border/80 bg-card text-muted-foreground group-hover:border-border group-hover:text-sidebar-foreground"
          }`}
        >
          <Ikon className="size-4 shrink-0" aria-hidden="true" />
        </span>
        {!ciut ? <span className="truncate">{label}</span> : null}
      </span>
      {!ciut ? (
        <ChevronRight
          className={`size-4 shrink-0 transition-transform ${
            aktif
              ? "text-sidebar-primary-foreground"
              : "text-muted-foreground/70 group-hover:translate-x-0.5 group-hover:text-sidebar-foreground"
          }`}
          aria-hidden="true"
        />
      ) : null}
    </>
  );

  const renderIsiSidebar = (ciut: boolean) => {
    const aktifUbahSandi =
      pathname === "/akun/password" || pathname.startsWith("/akun/password/");

    return (
      <div
        className={`flex h-full flex-col justify-between ${
          ciut ? "p-3" : "p-4"
        }`}
      >
        <div className="space-y-6">
          <div
            className={`flex items-center ${
              ciut ? "justify-center px-0" : "gap-3 px-2"
            }`}
          >
            <div className="size-10 shrink-0 overflow-hidden rounded-full bg-card">
              <Image
                src="/images/logo-himtekbi.png"
                alt="Logo HIMTEKBI"
                width={40}
                height={40}
                className="size-full scale-[1.03] object-cover object-top"
              />
            </div>
            {!ciut ? (
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-sidebar-foreground">
                  HIMTEKBI Workspace
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  {sesi.departemenNama ?? labelPeran(sesi.peran)}
                </p>
              </div>
            ) : null}
          </div>

          <nav aria-label="Navigasi utama" className="space-y-1.5">
            {itemNavigasi.map((item) => {
              const aktif =
                pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={ciut ? item.label : undefined}
                  aria-label={item.label}
                  onClick={() => setMenuTerbuka(false)}
                  aria-current={aktif ? "page" : undefined}
                  className={kelasTautanSidebar(aktif, ciut)}
                >
                  {renderIsiItemSidebar(item.ikon, item.label, aktif, ciut)}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="space-y-2.5 border-t border-sidebar-border pt-4">
          {ciut ? (
            <div
              title={`${sesi.nama} (${labelPeran(sesi.peran)})`}
              className="mx-auto flex size-10 items-center justify-center rounded-lg bg-card text-xs font-semibold text-foreground ring-1 ring-border"
            >
              {inisialPengguna || "U"}
            </div>
          ) : (
            <div className="rounded-lg border border-border bg-secondary/55 p-3">
              <p className="truncate text-sm font-medium text-foreground">
                {sesi.nama}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {sesi.email}
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge variant="secondary">{labelPeran(sesi.peran)}</Badge>
                {sesi.modeDemo ? <Badge variant="outline">Pratinjau</Badge> : null}
              </div>
            </div>
          )}

          {/* Menu Ubah Kata Sandi tepat di bawah bagian profil */}
          <Link
            href="/akun/password"
            title={ciut ? "Ubah Kata Sandi" : undefined}
            aria-label="Ubah Kata Sandi"
            onClick={() => setMenuTerbuka(false)}
            aria-current={aktifUbahSandi ? "page" : undefined}
            className={kelasTautanSidebar(aktifUbahSandi, ciut)}
          >
            {renderIsiItemSidebar(KeyRound, "Ubah Kata Sandi", aktifUbahSandi, ciut)}
          </Link>

          <form action={aksiLogout}>
            <Button
              type="submit"
              variant="outline"
              title={ciut ? "Keluar" : undefined}
              aria-label="Keluar"
              className={`min-h-11 w-full ${
                ciut ? "justify-center px-0" : "justify-start gap-2.5"
              }`}
            >
              <LogOut className="size-4 shrink-0" aria-hidden="true" />
              {!ciut ? <span>Keluar</span> : null}
            </Button>
          </form>
        </div>
      </div>
    );
  };

  return (
    <div className="flex min-h-dvh bg-background text-foreground print:block print:min-h-0 print:bg-transparent">
      {/* Sidebar Desktop (dapat diperkecil & diperlebar) */}
      <aside
        className={`relative z-40 hidden shrink-0 border-r border-sidebar-border bg-sidebar transition-[width] duration-200 lg:block print:hidden ${
          sidebarCiut ? "w-20" : "w-64"
        }`}
      >
        <div className="sticky top-0 h-dvh">
          {renderIsiSidebar(sidebarCiut)}
          <button
            type="button"
            onClick={() => setSidebarCiut((v) => !v)}
            aria-label={sidebarCiut ? "Perlebar sidebar" : "Perkecil sidebar"}
            title={sidebarCiut ? "Perlebar sidebar" : "Perkecil sidebar"}
            className="absolute top-4 -right-4 z-40 flex size-8 items-center justify-center rounded-full border border-sidebar-border bg-card text-muted-foreground shadow-sm transition-all hover:scale-105 hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {sidebarCiut ? (
              <ChevronsRight className="size-4" aria-hidden="true" />
            ) : (
              <ChevronsLeft className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </aside>

      {/* Drawer Mobile */}
      {menuTerbuka ? (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Menu navigasi">
          <button
            type="button"
            aria-label="Tutup menu"
            onClick={() => setMenuTerbuka(false)}
            className="fixed inset-0 bg-foreground/30 backdrop-blur-[1px]"
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-sidebar-border bg-sidebar shadow-lg">
            <div className="flex items-center justify-end px-3 pt-3">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setMenuTerbuka(false)}
                aria-label="Tutup menu navigasi"
                className="min-h-11 min-w-11"
              >
                <X className="size-5" />
              </Button>
            </div>
            <div className="flex-1 overflow-y-auto">{renderIsiSidebar(false)}</div>
          </aside>
        </div>
      ) : null}

      {/* Area Konten Utama */}
      <div className="flex min-w-0 flex-1 flex-col print:block">
        <header className="sticky top-0 z-30 flex min-h-16 items-center justify-between gap-3 border-b border-border bg-card px-4 shadow-2xs sm:px-6 print:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => setMenuTerbuka(true)}
              aria-label="Buka menu navigasi"
              className="min-h-11 min-w-11 lg:hidden"
            >
              <Menu className="size-5" />
            </Button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-foreground lg:hidden">
                HIMTEKBI Workspace
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {sesi.departemenNama ?? labelPeran(sesi.peran)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Lonceng Notifikasi */}
            <div ref={panelLoncengRef} className="relative">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={
                  belumDibaca > 0
                    ? `Notifikasi (${belumDibaca} belum dibaca)`
                    : "Notifikasi"
                }
                aria-expanded={loncengTerbuka}
                onClick={() => setLoncengTerbuka((v) => !v)}
                className="relative min-h-11 min-w-11"
              >
                <Bell className="size-5" />
                {belumDibaca > 0 ? (
                  <span className="absolute top-1.5 right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-primary-foreground">
                    {belumDibaca}
                  </span>
                ) : null}
              </Button>

              {loncengTerbuka ? (
                <div
                  role="dialog"
                  aria-label="Daftar notifikasi"
                  className="fixed inset-x-3 top-16 z-50 rounded-xl border border-border bg-popover p-3 text-popover-foreground shadow-lg sm:absolute sm:inset-x-auto sm:top-12 sm:right-0 sm:w-80"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
                    <p className="text-sm font-semibold">Notifikasi</p>
                    {belumDibaca > 0 ? (
                      <button
                        type="button"
                        onClick={tandaiSemua}
                        className="inline-flex min-h-9 items-center gap-1 text-xs font-medium text-primary hover:underline"
                      >
                        <CheckCheck className="size-3.5" aria-hidden="true" />
                        Tandai semua dibaca
                      </button>
                    ) : null}
                  </div>

                  {notifikasi.length === 0 ? (
                    <p className="py-6 text-center text-xs text-muted-foreground">
                      Belum ada notifikasi.
                    </p>
                  ) : (
                    <ul className="mt-2 max-h-72 space-y-1.5 overflow-y-auto">
                      {notifikasi.map((n) => (
                        <li key={n.id}>
                          <button
                            type="button"
                            onClick={() => bukaNotifikasi(n)}
                            className={`w-full rounded-lg p-2.5 text-left text-xs transition-colors hover:bg-muted ${
                              !n.dibaca ? "bg-accent/60" : "bg-transparent"
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-foreground">
                                {labelJenisNotifikasi(n.jenis)}
                              </span>
                              <span className="text-[11px] text-muted-foreground">
                                {formatTanggalPendek(n.waktu)}
                              </span>
                            </div>
                            <p className="mt-1 text-muted-foreground">{n.pesan}</p>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : null}
            </div>

            <form action={aksiLogout} className="lg:hidden">
              <Button
                type="submit"
                variant="outline"
                size="sm"
                className="min-h-11 px-3"
              >
                <LogOut className="size-4" aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Keluar</span>
              </Button>
            </form>
          </div>
        </header>

        <main className="w-full flex-1 px-4 py-6 sm:px-6 print:m-0 print:max-w-none print:p-0">
          {children}
        </main>
      </div>
    </div>
  );
}
