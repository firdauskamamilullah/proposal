"use client";

import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Send,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { aksiSubmitProposal } from "@/app/actions/wizard";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { periksaKelengkapanProposal } from "@/lib/data/wizard-m5-helpers";
import type {
  Dokumen,
  Jadwal,
  Kegiatan,
  Lampiran,
  Panitia,
  Penandatangan,
  RabItem,
} from "@/lib/types/database";

interface Tahap10Props {
  kegiatan: Kegiatan;
  dokumen: Dokumen;
  penandatangan: Penandatangan[];
  panitia: Panitia[];
  jadwal: Jadwal[];
  rabitem: RabItem[];
  lampiran: Lampiran[];
  bisaEdit: boolean;
  onLompatTahap: (tahap: number) => void;
}

export function Tahap10Submit({
  kegiatan,
  dokumen,
  penandatangan,
  panitia,
  jadwal,
  rabitem,
  lampiran,
  bisaEdit,
  onLompatTahap,
}: Tahap10Props) {
  const router = useRouter();
  const [dialogTerbuka, setDialogTerbuka] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [sedangKirim, mulaiTransisi] = useTransition();

  const periksa = periksaKelengkapanProposal({
    kegiatan,
    dokumen,
    penandatangan,
    panitia,
    jadwal,
    rabitem,
    lampiran,
  });

  const adalahRevisi = dokumen.status === "revisi";

  const kirimPengajuan = () => {
    setGalat(null);
    mulaiTransisi(async () => {
      const res = await aksiSubmitProposal(kegiatan.id);
      if (!res.sukses) {
        setGalat(res.pesan);
        setDialogTerbuka(false);
        return;
      }
      setDialogTerbuka(false);
      router.push(`/proker/${kegiatan.id}`);
      router.refresh();
    });
  };

  return (
    <div className="space-y-6">
      {galat ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/30 bg-destructive/10 p-3.5 text-sm text-destructive"
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <span>{galat}</span>
        </div>
      ) : null}

      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-foreground">
          Ringkasan Kelengkapan Sebelum Pengajuan
        </h3>
        <ul className="divide-y divide-border rounded-xl border border-border bg-card">
          {periksa.daftar.map((item) => (
            <li
              key={item.kode}
              className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
            >
              <div className="flex items-start gap-2.5">
                {item.lengkap ? (
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                ) : (
                  <AlertTriangle
                    className={`mt-0.5 size-4 shrink-0 ${
                      item.wajibUntukSubmit
                        ? "text-destructive"
                        : "text-muted-foreground"
                    }`}
                  />
                )}
                <div>
                  <p className="font-semibold text-foreground">{item.label}</p>
                  <p className="text-muted-foreground">{item.pesan}</p>
                </div>
              </div>

              {!item.lengkap && bisaEdit ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onLompatTahap(item.tahap)}
                  className="min-h-11 text-xs"
                >
                  Lengkapi Tahap {item.tahap}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      </div>

      {!periksa.siapSubmit ? (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 p-4 text-xs text-destructive"
        >
          <p className="font-semibold">
            Tombol pengajuan belum aktif karena ada bagian inti yang masih kosong:
          </p>
          <p className="mt-1">
            {periksa.daftarBlokir.map((b) => b.label).join(", ")}.
          </p>
        </div>
      ) : null}

      {periksa.daftarPeringatan.length > 0 && periksa.siapSubmit ? (
        <div
          className="rounded-xl border p-4 text-xs"
          style={{
            backgroundColor: "var(--status-revisi-bg)",
            color: "var(--status-revisi-fg)",
            borderColor: "currentColor",
          }}
        >
          <p className="font-semibold">Peringatan opsional:</p>
          <p className="mt-1">
            Lampiran (CV Pemateri / Desain Flyer / Banner / Sertifikat) belum diunggah.
            Anda tetap dapat mengajukan proposal sekarang.
          </p>
        </div>
      ) : null}

      <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/30 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="text-xs text-muted-foreground">
          <p className="font-semibold text-foreground">
            {adalahRevisi
              ? `Ajukan Ulang Proposal (akan membuat versi v${dokumen.versi + 1})`
              : `Ajukan Proposal ke BPH (akan membuat versi v${dokumen.versi + 1})`}
          </p>
          <p className="mt-0.5">
            Setelah dikirim, formulir akan terkunci sampai ada keputusan atau
            permintaan revisi.
          </p>
        </div>

        <Button
          type="button"
          disabled={!bisaEdit || !periksa.siapSubmit || sedangKirim}
          onClick={() => setDialogTerbuka(true)}
          className="min-h-11 shrink-0 gap-2 px-5"
        >
          <Send className="size-4" aria-hidden="true" />
          {adalahRevisi ? "Ajukan Ulang" : "Ajukan ke BPH"}
        </Button>
      </div>

      <Dialog open={dialogTerbuka} onOpenChange={setDialogTerbuka}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {adalahRevisi ? "Konfirmasi Pengajuan Ulang" : "Konfirmasi Ajukan ke BPH"}
            </DialogTitle>
            <DialogDescription>
              Proposal <strong>{kegiatan.nama}</strong> akan dikunci dan disimpan
              sebagai versi permanen <strong>v{dokumen.versi + 1}</strong>. Lanjutkan?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setDialogTerbuka(false)}
              className="min-h-11"
            >
              Periksa Lagi
            </Button>
            <Button
              type="button"
              disabled={sedangKirim}
              onClick={kirimPengajuan}
              className="min-h-11 gap-2"
            >
              <Send className="size-4" aria-hidden="true" />
              {sedangKirim ? "Mengajukan..." : "Ya, Ajukan Sekarang"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
