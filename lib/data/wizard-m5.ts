import crypto from "node:crypto";
import type { SesiPengguna } from "@/lib/auth/skema";
import { bacaPreviewDatabase, simpanPreviewDatabase } from "@/lib/data/preview-store";
import { ambilDataWizardProposal, type HasilSimpanWizard } from "@/lib/data/wizard";
import { periksaKelengkapanProposal } from "@/lib/data/wizard-m5-helpers";
import { apakahSupabaseTerkonfigurasi } from "@/lib/supabase/env";
import { buatKlienSupabaseServer } from "@/lib/supabase/server";
import type { Jadwal, RabItem, TahapPersetujuan } from "@/lib/types/database";
import { tahap6Skema, tahap7Skema } from "@/lib/validators/wizard-m5";

export async function simpanTahap6Wizard(
  sesi: SesiPengguna,
  kegiatanId: string,
  mentah: unknown,
): Promise<HasilSimpanWizard> {
  const data = await ambilDataWizardProposal(sesi, kegiatanId);
  if (!data) return { sukses: false, pesan: "Proker tidak ditemukan." };
  if (!data.bisaEdit) {
    return {
      sukses: false,
      pesan: "Dokumen yang sudah diajukan tidak dapat diubah (BR-1).",
    };
  }

  const parsed = tahap6Skema.safeParse(mentah);
  if (!parsed.success) {
    return {
      sukses: false,
      pesan: parsed.error.issues[0]?.message ?? "Data RAB tidak valid.",
    };
  }

  const sekarang = new Date().toISOString();
  const items = parsed.data.rabitem;

  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    const dok = db.dokumen.find((d) => d.id === data.dokumen.id);
    if (!dok) return { sukses: false, pesan: "Dokumen tidak ditemukan." };

    db.rabitem = db.rabitem.filter((r) => r.kegiatan_id !== kegiatanId);
    items.forEach((item, idx) => {
      db.rabitem.push({
        id: item.id.startsWith("rab-") ? crypto.randomUUID() : item.id,
        kegiatan_id: kegiatanId,
        tipe: item.tipe,
        sumber_atau_sie: item.sumber_atau_sie,
        kelompok: item.kelompok ?? null,
        keterangan: item.keterangan,
        tanggal: item.tanggal || null,
        jumlah: item.jumlah,
        satuan: item.satuan,
        harga: item.harga,
        urutan: item.urutan || idx + 1,
      } satisfies RabItem);
    });

    dok.tahap_form_terakhir = Math.max(dok.tahap_form_terakhir, 6);
    dok.diperbarui_pada = sekarang;
    simpanPreviewDatabase(db);
    return { sukses: true, diperbaruiPada: sekarang };
  }

  const supabase = await buatKlienSupabaseServer();
  await supabase.from("rabitem").delete().eq("kegiatan_id", kegiatanId);

  if (items.length > 0) {
    const { error } = await supabase.from("rabitem").insert(
      items.map((item, idx) => ({
        kegiatan_id: kegiatanId,
        tipe: item.tipe,
        sumber_atau_sie: item.sumber_atau_sie,
        kelompok: item.kelompok ?? null,
        keterangan: item.keterangan,
        tanggal: item.tanggal || null,
        jumlah: item.jumlah,
        satuan: item.satuan,
        harga: item.harga,
        urutan: item.urutan || idx + 1,
      })),
    );
    if (error) return { sukses: false, pesan: "Gagal menyimpan item RAB." };
  }

  await supabase
    .from("dokumen")
    .update({
      tahap_form_terakhir: Math.max(data.dokumen.tahap_form_terakhir, 6),
    })
    .eq("id", data.dokumen.id);

  return { sukses: true, diperbaruiPada: sekarang };
}

export async function simpanTahap7Wizard(
  sesi: SesiPengguna,
  kegiatanId: string,
  mentah: unknown,
): Promise<HasilSimpanWizard> {
  const data = await ambilDataWizardProposal(sesi, kegiatanId);
  if (!data) return { sukses: false, pesan: "Proker tidak ditemukan." };
  if (!data.bisaEdit) {
    return {
      sukses: false,
      pesan: "Dokumen yang sudah diajukan tidak dapat diubah (BR-1).",
    };
  }

  const parsed = tahap7Skema.safeParse(mentah);
  if (!parsed.success) {
    return {
      sukses: false,
      pesan: parsed.error.issues[0]?.message ?? "Data susunan acara tidak valid.",
    };
  }

  const sekarang = new Date().toISOString();
  const { persiapan, rundown } = parsed.data;

  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    const dok = db.dokumen.find((d) => d.id === data.dokumen.id);
    if (!dok) return { sukses: false, pesan: "Dokumen tidak ditemukan." };

    // Pertahankan jadwal `pelaksanaan` (Tahap 4), ganti `persiapan` & `rundown`
    db.jadwal = db.jadwal.filter(
      (j) => !(j.kegiatan_id === kegiatanId && j.jenis !== "pelaksanaan"),
    );

    for (const p of persiapan) {
      db.jadwal.push({
        id: p.id.startsWith("jdl-") ? crypto.randomUUID() : p.id,
        kegiatan_id: kegiatanId,
        jenis: "persiapan",
        tanggal: p.tanggal,
        jam_mulai: null,
        jam_selesai: null,
        tempat: null,
        acara: p.acara,
        keterangan: p.keterangan || null,
        pj_panitia_id: null,
        pj_manual: null,
      } satisfies Jadwal);
    }

    for (const r of rundown) {
      db.jadwal.push({
        id: r.id.startsWith("jdl-") ? crypto.randomUUID() : r.id,
        kegiatan_id: kegiatanId,
        jenis: "rundown",
        tanggal: r.tanggal,
        jam_mulai: r.jam_mulai,
        jam_selesai: r.jam_selesai,
        tempat: null,
        acara: r.acara,
        keterangan: null,
        pj_panitia_id: r.pj_panitia_id || null,
        pj_manual: r.pj_manual || null,
      } satisfies Jadwal);
    }

    dok.tahap_form_terakhir = Math.max(dok.tahap_form_terakhir, 7);
    dok.diperbarui_pada = sekarang;
    simpanPreviewDatabase(db);
    return { sukses: true, diperbaruiPada: sekarang };
  }

  const supabase = await buatKlienSupabaseServer();
  await supabase
    .from("jadwal")
    .delete()
    .eq("kegiatan_id", kegiatanId)
    .in("jenis", ["persiapan", "rundown"]);

  const barisBaru = [
    ...persiapan.map((p) => ({
      kegiatan_id: kegiatanId,
      jenis: "persiapan" as const,
      tanggal: p.tanggal,
      acara: p.acara,
      keterangan: p.keterangan || null,
    })),
    ...rundown.map((r) => ({
      kegiatan_id: kegiatanId,
      jenis: "rundown" as const,
      tanggal: r.tanggal,
      jam_mulai: r.jam_mulai,
      jam_selesai: r.jam_selesai,
      acara: r.acara,
      pj_panitia_id: r.pj_panitia_id || null,
      pj_manual: r.pj_manual || null,
    })),
  ];

  if (barisBaru.length > 0) {
    const { error } = await supabase.from("jadwal").insert(barisBaru);
    if (error) return { sukses: false, pesan: "Gagal menyimpan susunan acara." };
  }

  await supabase
    .from("dokumen")
    .update({
      tahap_form_terakhir: Math.max(data.dokumen.tahap_form_terakhir, 7),
    })
    .eq("id", data.dokumen.id);

  return { sukses: true, diperbaruiPada: sekarang };
}

export type HasilSubmitProposal =
  | { sukses: true; versiBaru: number }
  | { sukses: false; pesan: string };

/**
 * Mengajukan proposal (Tahap 10):
 * - Memblokir bila bagian inti belum lengkap (PRD 7.3 Tahap 10).
 * - Menaikkan versi & membuat snapshot permanen di `dokumen_versi` (BR-5).
 * - Mengubah status menjadi `diajukan` dan mengunci form (BR-1).
 * - Mengembalikan ke tahap peminta revisi (BR-6) atau `bph` bila baru pertama diajukan.
 */
export async function submitProposalWizard(
  sesi: SesiPengguna,
  kegiatanId: string,
): Promise<HasilSubmitProposal> {
  const data = await ambilDataWizardProposal(sesi, kegiatanId);
  if (!data) return { sukses: false, pesan: "Proker tidak ditemukan." };

  if (data.dokumen.status !== "draft" && data.dokumen.status !== "revisi") {
    return {
      sukses: false,
      pesan: "Dokumen sudah diajukan dan tidak bisa dikirim ulang saat ini.",
    };
  }

  const periksa = periksaKelengkapanProposal(data);
  if (!periksa.siapSubmit) {
    const namaBagian = periksa.daftarBlokir.map((b) => b.label).join(", ");
    return {
      sukses: false,
      pesan: `Pengajuan diblokir. Lengkapi bagian inti terlebih dahulu: ${namaBagian}.`,
    };
  }

  const versiBaru = data.dokumen.versi + 1;
  const adalahPengajuanUlang = data.dokumen.status === "revisi";
  const sekarang = new Date().toISOString();

  const snapshot = {
    versi: versiBaru,
    diajukan_pada: sekarang,
    kegiatan: data.kegiatan,
    departemen: data.departemenNama,
    isi: data.dokumen.isi,
    penandatangan: data.penandatangan,
    panitia: data.panitia,
    jadwal: data.jadwal,
    rabitem: data.rabitem,
    lampiran: data.lampiran,
  };

  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    const dok = db.dokumen.find((d) => d.id === data.dokumen.id);
    if (!dok) return { sukses: false, pesan: "Dokumen tidak ditemukan." };

    // BR-6: Bila revisi dari tahap selain departemen, kembali ke tahap peminta revisi (default 'bph')
    const persetujuanRevisi = [...db.persetujuan]
      .reverse()
      .find((p) => p.dokumen_id === dok.id && p.keputusan === "revisi");
    const tahapTujuan: TahapPersetujuan = adalahPengajuanUlang
      ? (persetujuanRevisi?.tahap ?? (dok.tahap === "departemen" ? "bph" : dok.tahap))
      : "bph";

    dok.versi = versiBaru;
    dok.status = "diajukan";
    dok.tahap = tahapTujuan;
    dok.tahap_form_terakhir = 10;
    dok.diperbarui_pada = sekarang;

    db.dokumen_versi.push({
      id: crypto.randomUUID(),
      dokumen_id: dok.id,
      versi: versiBaru,
      snapshot,
      diajukan_oleh: sesi.anggotaId,
      diajukan_pada: sekarang,
    });

    db.riwayat_aktivitas.unshift({
      id: crypto.randomUUID(),
      kegiatan_id: kegiatanId,
      dokumen_id: dok.id,
      pelaku_id: sesi.anggotaId,
      aksi: adalahPengajuanUlang ? "mengajukan_ulang" : "mengajukan_proposal",
      detail: { versi: versiBaru, tahap: tahapTujuan },
      waktu: sekarang,
    });

    const penerimaBph = db.anggota.filter((a) => a.peran === "bph" && a.aktif);
    for (const bph of penerimaBph) {
      db.notifikasi.unshift({
        id: crypto.randomUUID(),
        penerima_id: bph.id,
        kegiatan_id: kegiatanId,
        jenis: "dokumen_diajukan",
        pesan: `${data.kegiatan.nama} (v${versiBaru}) diajukan oleh ${data.departemenNama}.`,
        dibaca: false,
        waktu: sekarang,
      });
    }

    simpanPreviewDatabase(db);
    return { sukses: true, versiBaru };
  }

  const supabase = await buatKlienSupabaseServer();

  const { data: revTerakhir } = await supabase
    .from("persetujuan")
    .select("tahap")
    .eq("dokumen_id", data.dokumen.id)
    .eq("keputusan", "revisi")
    .order("waktu", { ascending: false })
    .limit(1)
    .maybeSingle();

  const tahapTujuan: TahapPersetujuan = adalahPengajuanUlang
    ? ((revTerakhir?.tahap as TahapPersetujuan | undefined) ??
      (data.dokumen.tahap === "departemen" ? "bph" : data.dokumen.tahap))
    : "bph";

  const { error: errVersi } = await supabase.from("dokumen_versi").insert({
    dokumen_id: data.dokumen.id,
    versi: versiBaru,
    snapshot,
    diajukan_oleh: sesi.anggotaId,
  });

  if (errVersi) {
    return { sukses: false, pesan: "Gagal menyimpan snapshot versi dokumen." };
  }

  const { error: errDok } = await supabase
    .from("dokumen")
    .update({
      versi: versiBaru,
      status: "diajukan",
      tahap: tahapTujuan,
      tahap_form_terakhir: 10,
    })
    .eq("id", data.dokumen.id);

  if (errDok) {
    return { sukses: false, pesan: "Gagal memperbarui status pengajuan." };
  }

  await supabase.from("riwayat_aktivitas").insert({
    kegiatan_id: kegiatanId,
    dokumen_id: data.dokumen.id,
    pelaku_id: sesi.anggotaId,
    aksi: adalahPengajuanUlang ? "mengajukan_ulang" : "mengajukan_proposal",
    detail: { versi: versiBaru, tahap: tahapTujuan },
  });

  const { data: daftarBph } = await supabase
    .from("anggota")
    .select("id")
    .eq("peran", "bph")
    .eq("aktif", true);

  if (daftarBph && daftarBph.length > 0) {
    await supabase.from("notifikasi").insert(
      daftarBph.map((b) => ({
        penerima_id: b.id,
        kegiatan_id: kegiatanId,
        jenis: "dokumen_diajukan",
        pesan: `${data.kegiatan.nama} (v${versiBaru}) diajukan oleh ${data.departemenNama}.`,
      })),
    );
  }

  return { sukses: true, versiBaru };
}
