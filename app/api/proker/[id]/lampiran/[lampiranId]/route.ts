import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { ambilSesiPengguna } from "@/lib/auth/sesi";
import { bacaPreviewDatabase, simpanPreviewDatabase } from "@/lib/data/preview-store";
import { ambilDataWizardProposal } from "@/lib/data/wizard";
import { apakahSupabaseTerkonfigurasi } from "@/lib/supabase/env";
import { buatKlienSupabaseServer } from "@/lib/supabase/server";

function mimeDariPath(filePath: string): string {
  const lower = filePath.toLowerCase();
  if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
  if (lower.endsWith(".png")) return "image/png";
  return "application/pdf";
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string; lampiranId: string }> },
) {
  const sesi = await ambilSesiPengguna();
  if (!sesi) {
    return NextResponse.json({ error: "Belum masuk." }, { status: 401 });
  }

  const { id, lampiranId } = await context.params;
  const data = await ambilDataWizardProposal(sesi, id);
  if (!data) {
    return NextResponse.json({ error: "Proker tidak ditemukan." }, { status: 404 });
  }

  const item = data.lampiran.find((l) => l.id === lampiranId);
  if (!item) {
    return NextResponse.json({ error: "Lampiran tidak ditemukan." }, { status: 404 });
  }

  if (!apakahSupabaseTerkonfigurasi()) {
    const lokasiLokal = path.join(
      process.cwd(),
      ".next",
      "himtekbi-lampiran",
      item.file_path,
    );
    if (!fs.existsSync(lokasiLokal)) {
      return NextResponse.json({ error: "Berkas fisik tidak ditemukan." }, { status: 404 });
    }
    const buf = fs.readFileSync(lokasiLokal);
    return new NextResponse(new Uint8Array(buf), {
      status: 200,
      headers: {
        "Content-Type": mimeDariPath(item.file_path),
        "Content-Disposition": "inline",
      },
    });
  }

  const supabase = await buatKlienSupabaseServer();
  const { data: signed, error } = await supabase.storage
    .from("lampiran")
    .createSignedUrl(item.file_path, 300);

  if (error || !signed?.signedUrl) {
    return NextResponse.json(
      { error: "Gagal membuat tautan berkas." },
      { status: 500 },
    );
  }

  return NextResponse.redirect(signed.signedUrl);
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string; lampiranId: string }> },
) {
  const sesi = await ambilSesiPengguna();
  if (!sesi) {
    return NextResponse.json({ error: "Belum masuk." }, { status: 401 });
  }

  const { id, lampiranId } = await context.params;
  const data = await ambilDataWizardProposal(sesi, id);
  if (!data) {
    return NextResponse.json({ error: "Proker tidak ditemukan." }, { status: 404 });
  }
  if (!data.bisaEdit) {
    return NextResponse.json(
      { error: "Dokumen terkunci dan lampiran tidak bisa dihapus." },
      { status: 403 },
    );
  }

  const item = data.lampiran.find((l) => l.id === lampiranId);
  if (!item) {
    return NextResponse.json({ error: "Lampiran tidak ditemukan." }, { status: 404 });
  }

  if (!apakahSupabaseTerkonfigurasi()) {
    const lokasiLokal = path.join(
      process.cwd(),
      ".next",
      "himtekbi-lampiran",
      item.file_path,
    );
    if (fs.existsSync(lokasiLokal)) {
      fs.unlinkSync(lokasiLokal);
    }
    const db = bacaPreviewDatabase();
    db.lampiran = db.lampiran.filter((l) => l.id !== lampiranId);
    simpanPreviewDatabase(db);
    return NextResponse.json({ sukses: true });
  }

  const supabase = await buatKlienSupabaseServer();
  await supabase.storage.from("lampiran").remove([item.file_path]);
  await supabase.from("lampiran").delete().eq("id", lampiranId);
  return NextResponse.json({ sukses: true });
}
