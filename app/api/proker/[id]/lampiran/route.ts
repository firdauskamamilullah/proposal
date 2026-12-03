import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";
import { ambilSesiPengguna } from "@/lib/auth/sesi";
import { bacaPreviewDatabase, simpanPreviewDatabase } from "@/lib/data/preview-store";
import { ambilDataWizardProposal } from "@/lib/data/wizard";
import { apakahSupabaseTerkonfigurasi } from "@/lib/supabase/env";
import { buatKlienSupabaseServer } from "@/lib/supabase/server";
import type { JenisLampiran } from "@/lib/types/database";
import { berkasUnggahanSkema } from "@/lib/validators/skema";

const JENIS_VALID: JenisLampiran[] = ["cv_pemateri", "flyer", "banner", "sertifikat"];

function ekstensiDariMime(mime: string): string {
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/png") return "png";
  return "pdf";
}

export async function POST(
  request: Request,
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
  if (!data.bisaEdit) {
    return NextResponse.json(
      { error: "Dokumen terkunci dan tidak dapat menerima unggahan baru." },
      { status: 403 },
    );
  }

  const formData = await request.formData();
  const jenis = String(formData.get("jenis") ?? "") as JenisLampiran;
  const label = String(formData.get("label") ?? "").trim();
  const berkas = formData.get("berkas");

  if (!JENIS_VALID.includes(jenis)) {
    return NextResponse.json({ error: "Jenis lampiran tidak valid." }, { status: 400 });
  }
  if (!(berkas instanceof File)) {
    return NextResponse.json({ error: "Berkas wajib dipilih." }, { status: 400 });
  }

  const cekBerkas = berkasUnggahanSkema.safeParse({
    nama: berkas.name,
    tipeMime: berkas.type,
    ukuranByte: berkas.size,
  });

  if (!cekBerkas.success) {
    return NextResponse.json(
      { error: cekBerkas.error.issues[0]?.message ?? "Berkas tidak valid." },
      { status: 400 },
    );
  }

  const ext = ekstensiDariMime(berkas.type);
  const filePath = `${id}/${jenis}/${crypto.randomUUID()}.${ext}`;
  const buffer = Buffer.from(await berkas.arrayBuffer());
  const labelAkhir = label || berkas.name;

  if (!apakahSupabaseTerkonfigurasi()) {
    const lokasiLokal = path.join(
      process.cwd(),
      ".next",
      "himtekbi-lampiran",
      filePath,
    );
    fs.mkdirSync(path.dirname(lokasiLokal), { recursive: true });
    fs.writeFileSync(lokasiLokal, buffer);

    const db = bacaPreviewDatabase();
    const lampiranBaru = {
      id: crypto.randomUUID(),
      kegiatan_id: id,
      jenis,
      label: labelAkhir,
      file_path: filePath,
      urutan: db.lampiran.filter((l) => l.kegiatan_id === id).length + 1,
    };
    db.lampiran.push(lampiranBaru);
    const dok = db.dokumen.find((d) => d.id === data.dokumen.id);
    if (dok) {
      dok.tahap_form_terakhir = Math.max(dok.tahap_form_terakhir, 8);
      dok.diperbarui_pada = new Date().toISOString();
    }
    simpanPreviewDatabase(db);

    return NextResponse.json({ lampiran: lampiranBaru }, { status: 201 });
  }

  const supabase = await buatKlienSupabaseServer();
  const { error: errUpload } = await supabase.storage
    .from("lampiran")
    .upload(filePath, buffer, {
      contentType: berkas.type,
      upsert: false,
    });

  if (errUpload) {
    return NextResponse.json(
      { error: "Gagal mengunggah berkas ke penyimpanan." },
      { status: 500 },
    );
  }

  const { data: lampiranBaru, error: errDb } = await supabase
    .from("lampiran")
    .insert({
      kegiatan_id: id,
      jenis,
      label: labelAkhir,
      file_path: filePath,
      urutan: data.lampiran.length + 1,
    })
    .select("*")
    .single();

  if (errDb || !lampiranBaru) {
    return NextResponse.json(
      { error: "Gagal mencatat metadata lampiran." },
      { status: 500 },
    );
  }

  return NextResponse.json({ lampiran: lampiranBaru }, { status: 201 });
}
