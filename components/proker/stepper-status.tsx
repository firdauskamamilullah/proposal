import { AlertTriangle, Check } from "lucide-react";
import {
  hitungLangkahAktifStatus,
  LANGKAH_STATUS_7,
} from "@/lib/data/detail-helpers";
import type { StatusDokumen, TahapPersetujuan } from "@/lib/types/database";

interface StepperStatusProps {
  status: StatusDokumen;
  tahap: TahapPersetujuan;
}

export function StepperStatus({ status, tahap }: StepperStatusProps) {
  const langkahAktif = hitungLangkahAktifStatus(status, tahap);
  const sedangRevisi = status === "revisi";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="font-semibold text-foreground">
          Alur Persetujuan Proposal (7 Tahap)
        </span>
        {sedangRevisi ? (
          <span
            className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold"
            style={{
              backgroundColor: "var(--status-revisi-bg)",
              color: "var(--status-revisi-fg)",
            }}
          >
            <AlertTriangle className="size-3.5" aria-hidden="true" />
            Dikembalikan untuk revisi di Departemen
          </span>
        ) : null}
      </div>

      <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {LANGKAH_STATUS_7.map((langkah) => {
          const selesai =
            status === "selesai" || langkah.urutan < langkahAktif;
          const aktif = status !== "selesai" && langkah.urutan === langkahAktif;

          return (
            <li
              key={langkah.kode}
              aria-current={aktif ? "step" : undefined}
              className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs ${
                aktif
                  ? sedangRevisi
                    ? "border-current font-semibold"
                    : "border-primary bg-primary text-primary-foreground font-semibold"
                  : selesai
                    ? "border-border bg-accent text-accent-foreground"
                    : "border-border bg-muted/30 text-muted-foreground"
              }`}
              style={
                aktif && sedangRevisi
                  ? {
                      backgroundColor: "var(--status-revisi-bg)",
                      color: "var(--status-revisi-fg)",
                    }
                  : undefined
              }
            >
              <span className="flex size-5 shrink-0 items-center justify-center rounded-full border border-current/30 text-[11px] font-bold">
                {selesai ? (
                  <Check className="size-3" aria-hidden="true" />
                ) : (
                  langkah.urutan
                )}
              </span>
              <span className="truncate">{langkah.label}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
