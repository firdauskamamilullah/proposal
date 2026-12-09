"use client";

import { ExternalLink, FileText, Loader2 } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";

interface PratinjauPdfCetakProps {
  urlBerkas: string;
  judul: string;
}

/**
 * Merender setiap halaman dokumen PDF menjadi gambar PNG resolusi cetak
 * agar lampiran PDF (seperti CV Pemateri) tampil di layar pratinjau
 * sekaligus ikut tercetak penuh di menu Cetak / Simpan PDF.
 */
export function PratinjauPdfCetak({
  urlBerkas,
  judul,
}: PratinjauPdfCetakProps) {
  const [halamanGambar, setHalamanGambar] = useState<string[]>([]);
  const [status, setStatus] = useState<"memuat" | "siap" | "gagal">("memuat");

  useEffect(() => {
    let dibatalkan = false;

    async function renderSemuaHalaman() {
      setStatus("memuat");
      try {
        const res = await fetch(urlBerkas);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const buffer = await res.arrayBuffer();

        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

        const doc = await pdfjs.getDocument({
          data: new Uint8Array(buffer),
        }).promise;

        const hasil: string[] = [];
        for (let nomor = 1; nomor <= doc.numPages; nomor += 1) {
          if (dibatalkan) return;
          const page = await doc.getPage(nomor);
          const viewport = page.getViewport({ scale: 2 });
          const canvas = document.createElement("canvas");
          canvas.width = Math.floor(viewport.width);
          canvas.height = Math.floor(viewport.height);

          await page.render({
            canvas,
            viewport,
            intent: "print",
          }).promise;

          hasil.push(canvas.toDataURL("image/png"));
        }

        if (!dibatalkan) {
          setHalamanGambar(hasil);
          setStatus("siap");
        }
      } catch {
        if (!dibatalkan) {
          setStatus("gagal");
        }
      }
    }

    void renderSemuaHalaman();
    return () => {
      dibatalkan = true;
    };
  }, [urlBerkas]);

  return (
    <figure className="space-y-2 text-center">
      <div className="flex justify-end print:hidden">
        <a
          href={urlBerkas}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-sans text-xs font-medium text-primary hover:underline"
        >
          <ExternalLink className="size-3.5" aria-hidden="true" />
          Buka PDF asli
        </a>
      </div>

      <div className="border border-naskah-garis bg-naskah-kertas p-2">
        {status === "memuat" ? (
          <div className="flex items-center justify-center gap-2 bg-muted/20 py-8 font-sans text-xs text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            <span>Menyiapkan halaman PDF untuk pratinjau dan cetak…</span>
          </div>
        ) : null}

        {status === "siap" && halamanGambar.length > 0 ? (
          <div className="space-y-3">
            {halamanGambar.map((src, idx) => (
              <div
                key={`${judul}-hal-${idx + 1}`}
                className="break-inside-avoid space-y-1 text-center"
              >
                {halamanGambar.length > 1 ? (
                  <p className="font-sans text-[10px] text-muted-foreground">
                    Halaman {idx + 1} dari {halamanGambar.length}
                  </p>
                ) : null}
                <Image
                  src={src}
                  alt={`${judul} - Halaman ${idx + 1}`}
                  unoptimized
                  loading="eager"
                  width={1200}
                  height={1697}
                  className="mx-auto block h-auto max-h-[22cm] w-auto max-w-full object-contain"
                />
              </div>
            ))}
          </div>
        ) : null}

        {status === "gagal" ? (
          <p className="py-4 text-center text-[10pt] italic text-muted-foreground">
            Dokumen PDF terlampir. (Klik &ldquo;Buka PDF asli&rdquo; untuk melihat
            berkas).
          </p>
        ) : null}
      </div>

      <figcaption
        className="flex items-center justify-center gap-1.5 text-center text-[11pt] font-normal text-naskah-tinta"
        style={{ fontFamily: "Arial, Helvetica, sans-serif" }}
      >
        <FileText className="size-3.5 shrink-0 print:hidden" aria-hidden="true" />
        <span>{judul}</span>
      </figcaption>
    </figure>
  );
}
