import type { StatusDokumen, TahapPersetujuan } from "@/lib/types/database";

const KONFIG_STATUS: Record<
  StatusDokumen,
  { label: string; bg: string; fg: string }
> = {
  draft: {
    label: "Draft",
    bg: "var(--status-draft-bg)",
    fg: "var(--status-draft-fg)",
  },
  diajukan: {
    label: "Diajukan",
    bg: "var(--status-diajukan-bg)",
    fg: "var(--status-diajukan-fg)",
  },
  revisi: {
    label: "Perlu Revisi",
    bg: "var(--status-revisi-bg)",
    fg: "var(--status-revisi-fg)",
  },
  disetujui: {
    label: "Disetujui",
    bg: "var(--status-disetujui-bg)",
    fg: "var(--status-disetujui-fg)",
  },
  selesai: {
    label: "Selesai",
    bg: "var(--status-selesai-bg)",
    fg: "var(--status-selesai-fg)",
  },
};

export function labelTahap(tahap: TahapPersetujuan): string {
  switch (tahap) {
    case "departemen":
      return "Departemen";
    case "bph":
      return "BPH";
    case "bem":
      return "BEM";
    case "dpm":
      return "DPM";
    case "kemahasiswaan":
      return "Kemahasiswaan";
  }
}

export function LencanaStatus({ status }: { status: StatusDokumen }) {
  const cfg = KONFIG_STATUS[status];
  return (
    <span
      className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap"
      style={{ backgroundColor: cfg.bg, color: cfg.fg }}
    >
      {cfg.label}
    </span>
  );
}
