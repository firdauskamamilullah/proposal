"use client";

import { CheckCircle2, Circle, MessageSquare, Send } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { aksiBalasKomentar, aksiTandaiKomentar } from "@/app/actions/detail";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { labelPeran } from "@/lib/auth/skema";
import type { KomentarDenganPenulis } from "@/lib/data/detail";

interface PanelKomentarProps {
  kegiatanId: string;
  dokumenId: string;
  komentar: KomentarDenganPenulis[];
}

export function PanelKomentar({
  kegiatanId,
  dokumenId,
  komentar,
}: PanelKomentarProps) {
  const router = useRouter();
  const [balasanDraft, setBalasanDraft] = useState<Record<string, string>>({});
  const [galat, setGalat] = useState<string | null>(null);
  const [sedangProses, mulaiTransisi] = useTransition();

  const komentarInduk = komentar.filter((k) => k.induk_id === null);

  const toggleSelesai = (komentarId: string, selesaiBaru: boolean) => {
    setGalat(null);
    mulaiTransisi(async () => {
      const res = await aksiTandaiKomentar(kegiatanId, komentarId, selesaiBaru);
      if (!res.sukses) {
        setGalat(res.pesan);
        return;
      }
      router.refresh();
    });
  };

  const kirimBalasan = (indukId: string) => {
    const isi = (balasanDraft[indukId] ?? "").trim();
    if (!isi) {
      setGalat("Isi balasan tidak boleh kosong.");
      return;
    }
    setGalat(null);
    mulaiTransisi(async () => {
      const res = await aksiBalasKomentar(kegiatanId, {
        dokumenId,
        indukId,
        isi,
      });
      if (!res.sukses) {
        setGalat(res.pesan);
        return;
      }
      setBalasanDraft((prev) => ({ ...prev, [indukId]: "" }));
      router.refresh();
    });
  };

  return (
    <div className="space-y-4">
      {galat ? (
        <p role="alert" className="text-xs font-medium text-destructive">
          {galat}
        </p>
      ) : null}

      {komentarInduk.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
          Belum ada komentar atau catatan revisi pada dokumen ini.
        </div>
      ) : (
        <ul className="space-y-4">
          {komentarInduk.map((induk) => {
            const daftarBalasan = komentar.filter(
              (b) => b.induk_id === induk.id,
            );

            return (
              <li
                key={induk.id}
                className="space-y-3 rounded-xl border border-border bg-card p-4"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="secondary">{induk.bagian}</Badge>
                      <Badge variant="outline">v{induk.versi}</Badge>
                      <Badge variant={induk.selesai ? "secondary" : "destructive"}>
                        {induk.selesai ? "Sudah Diperbaiki" : "Belum Diperbaiki"}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Oleh <strong className="text-foreground">{induk.penulisNama}</strong>
                      {induk.penulisPeran ? ` (${labelPeran(induk.penulisPeran)})` : ""}
                    </p>
                    <p className="pt-1 text-sm text-foreground">{induk.isi}</p>
                  </div>

                  <Button
                    type="button"
                    variant={induk.selesai ? "outline" : "default"}
                    size="sm"
                    disabled={sedangProses}
                    onClick={() => toggleSelesai(induk.id, !induk.selesai)}
                    className="min-h-11 shrink-0 gap-1.5 text-xs"
                  >
                    {induk.selesai ? (
                      <>
                        <Circle className="size-3.5" aria-hidden="true" />
                        Buka Kembali
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="size-3.5" aria-hidden="true" />
                        Tandai Diperbaiki
                      </>
                    )}
                  </Button>
                </div>

                {/* Daftar Balasan */}
                {daftarBalasan.length > 0 ? (
                  <ul className="space-y-2 border-l-2 border-border pl-4">
                    {daftarBalasan.map((b) => (
                      <li key={b.id} className="rounded-lg bg-muted/40 p-2.5 text-xs">
                        <p className="font-semibold text-foreground">
                          {b.penulisNama}
                        </p>
                        <p className="mt-0.5 text-muted-foreground">{b.isi}</p>
                      </li>
                    ))}
                  </ul>
                ) : null}

                {/* Form Balas */}
                <div className="flex flex-col gap-2 pt-1 sm:flex-row">
                  <div className="relative flex-1">
                    <MessageSquare
                      className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <Input
                      value={balasanDraft[induk.id] ?? ""}
                      onChange={(e) =>
                        setBalasanDraft((prev) => ({
                          ...prev,
                          [induk.id]: e.target.value,
                        }))
                      }
                      placeholder="Tulis balasan untuk komentar ini..."
                      aria-label="Balas komentar"
                      className="min-h-11 pl-9 text-xs"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={sedangProses}
                    onClick={() => kirimBalasan(induk.id)}
                    className="min-h-11 gap-1.5 px-4 text-xs"
                  >
                    <Send className="size-3.5" aria-hidden="true" />
                    Balas
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
