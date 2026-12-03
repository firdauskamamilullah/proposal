"use client";

import { AlertCircle, CheckCircle2, FlaskConical, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { aksiSimulasiBph } from "@/app/actions/detail";
import { LencanaStatus } from "@/components/dashboard/lencana-status";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import type { ItemSimulasiProker } from "@/lib/data/detail";
import { BAGIAN_KOMENTAR } from "@/lib/validators/komentar";

interface PanelSimulasiProps {
  daftarProker: ItemSimulasiProker[];
}

export function PanelSimulasi({ daftarProker }: PanelSimulasiProps) {
  const router = useRouter();
  const [kegiatanId, setKegiatanId] = useState(
    daftarProker[0]?.kegiatanId ?? "",
  );
  const [bagian, setBagian] = useState<string>(BAGIAN_KOMENTAR[5]);
  const [isiKomentar, setIsiKomentar] = useState(
    "Mohon periksa kembali rincian biaya pada bagian RAB.",
  );
  const [pesanHasil, setPesanHasil] = useState<{
    sukses: boolean;
    pesan: string;
  } | null>(null);
  const [sedangKirim, mulaiTransisi] = useTransition();

  const prokerTerpilih = daftarProker.find((p) => p.kegiatanId === kegiatanId);

  const kirimKeputusan = (keputusan: "revisi" | "disetujui") => {
    if (!kegiatanId) return;
    setPesanHasil(null);
    mulaiTransisi(async () => {
      const res = await aksiSimulasiBph({
        kegiatanId,
        keputusan,
        bagian: keputusan === "revisi" ? bagian : undefined,
        isi: keputusan === "revisi" ? isiKomentar : undefined,
      });
      setPesanHasil(res);
      if (res.sukses) {
        router.refresh();
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <FlaskConical className="size-5 text-primary" aria-hidden="true" />
            <h1 className="text-2xl font-semibold tracking-tight text-foreground">
              Panel Simulasi BPH (Khusus Dev)
            </h1>
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            Digunakan di Fase 1 untuk menguji alur revisi, komentar, notifikasi, dan
            persetujuan tanpa UI BPH Fase 2. Nonaktif otomatis di produksi.
          </p>
        </div>
        <Badge variant="outline">Non-Produksi</Badge>
      </div>

      {pesanHasil ? (
        <div
          role={pesanHasil.sukses ? "status" : "alert"}
          className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-sm ${
            pesanHasil.sukses
              ? "border-border bg-accent text-accent-foreground"
              : "border-destructive/30 bg-destructive/10 text-destructive"
          }`}
        >
          {pesanHasil.sukses ? (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          ) : (
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          )}
          <span>{pesanHasil.pesan}</span>
        </div>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Simulasi Keputusan BPH</CardTitle>
          <CardDescription>
            Pilih proker, lalu minta revisi (menambah komentar &amp; membuka wizard)
            atau setujui proposal.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-1.5">
            <Label htmlFor="sim-proker">Pilih Program Kerja</Label>
            <select
              id="sim-proker"
              value={kegiatanId}
              onChange={(e) => setKegiatanId(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              {daftarProker.map((p) => (
                <option key={p.kegiatanId} value={p.kegiatanId}>
                  {p.nama} ({p.departemenNama}) — [{p.status} · v{p.versi}]
                </option>
              ))}
            </select>
          </div>

          {prokerTerpilih ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 p-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-foreground">
                  Status saat ini:
                </span>
                <LencanaStatus status={prokerTerpilih.status} />
                <span>Tahap: {prokerTerpilih.tahap}</span>
                <span>Versi: v{prokerTerpilih.versi}</span>
              </div>
              <Link
                href={`/proker/${prokerTerpilih.kegiatanId}`}
                className="font-medium text-primary hover:underline"
              >
                Buka Halaman Detail →
              </Link>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="sim-bagian">Bagian yang Dikomentari (untuk Revisi)</Label>
            <select
              id="sim-bagian"
              value={bagian}
              onChange={(e) => setBagian(e.target.value)}
              className="min-h-11 w-full rounded-lg border border-input bg-background px-3 text-sm"
            >
              {BAGIAN_KOMENTAR.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="sim-komentar">Isi Komentar Revisi BPH</Label>
            <textarea
              id="sim-komentar"
              rows={3}
              value={isiKomentar}
              onChange={(e) => setIsiKomentar(e.target.value)}
              placeholder="Tuliskan catatan revisi untuk departemen..."
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={!kegiatanId || sedangKirim}
              onClick={() => kirimKeputusan("revisi")}
              className="min-h-11 gap-2"
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Minta Revisi sebagai BPH
            </Button>
            <Button
              type="button"
              disabled={!kegiatanId || sedangKirim}
              onClick={() => kirimKeputusan("disetujui")}
              className="min-h-11 gap-2"
            >
              <CheckCircle2 className="size-4" aria-hidden="true" />
              Setujui Proposal sebagai BPH
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
