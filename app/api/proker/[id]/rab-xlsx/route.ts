import { NextResponse } from "next/server";
import { ambilSesiPengguna } from "@/lib/auth/sesi";
import { ambilDataWizardProposal } from "@/lib/data/wizard";
import { buatWorkbookRabXlsx } from "@/lib/export/rab-xlsx";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const sesi = await ambilSesiPengguna();
  if (!sesi) {
    return NextResponse.json({ error: "Belum masuk." }, { status: 401 });
  }

  const { id } = await context.params;
  const data = await ambilDataWizardProposal(sesi, id);
  if (!data) {
    return NextResponse.json({ error: "Proker tidak ditemukan." }, { status: 404 });
  }

  const mitra = data.kegiatan.mitra_id
    ? (data.daftarMitra.find((m) => m.id === data.kegiatan.mitra_id)?.nama ?? null)
    : null;

  const buffer = await buatWorkbookRabXlsx({
    kegiatan: data.kegiatan,
    departemenNama: data.departemenNama,
    mitraNama: mitra,
    items: data.rabitem,
  });

  const slugNama = data.kegiatan.nama
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="RAB-${slugNama || "proposal"}.xlsx"`,
    },
  });
}
