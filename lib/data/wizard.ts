import crypto from "node:crypto";
import type { SesiPengguna } from "@/lib/auth/skema";
import { bacaPreviewDatabase, simpanPreviewDatabase } from "@/lib/data/preview-store";
import {
  susunPenandatanganOtomatis,
  type DataWizardProposal,
} from "@/lib/data/wizard-helpers";
import { apakahSupabaseTerkonfigurasi } from "@/lib/supabase/env";
import { buatKlienSupabaseServer } from "@/lib/supabase/server";
import type {
  Anggota,
  Dokumen,
  Jadwal,
  Kegiatan,
  Komentar,
  Lampiran,
  OrganisasiMitra,
  Panitia,
  Pejabat,
  Penandatangan,
  RabItem,
} from "@/lib/types/database";
import {
  tahap1Skema,
  tahap2Skema,
  tahap3Skema,
  tahap4Skema,
  tahap5Skema,
} from "@/lib/validators/wizard";

export async function ambilDataWizardProposal(
  sesi: SesiPengguna,
  kegiatanId: string,
): Promise<DataWizardProposal | null> {
  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    const kegiatan = db.kegiatan.find((k) => k.id === kegiatanId);
    if (!kegiatan) return null;

    if (
      sesi.peran === "koordinator_departemen" &&
      kegiatan.departemen_id !== sesi.departemenId
    ) {
      return null;
    }

    const dokumen = db.dokumen.find(
      (d) => d.kegiatan_id === kegiatan.id && d.tipe === "proposal",
    );
    if (!dokumen) return null;

    const dept = db.departemen.find((d) => d.id === kegiatan.departemen_id);
    let penandatangan = db.penandatangan
      .filter((p) => p.dokumen_id === dokumen.id)
      .sort((a, b) => a.urutan - b.urutan);

    if (penandatangan.length === 0) {
      const ketua = kegiatan.ketua_pelaksana_id
        ? (db.anggota.find((a) => a.id === kegiatan.ketua_pelaksana_id) ?? null)
        : null;
      const mitra = kegiatan.mitra_id
        ? (db.organisasi_mitra.find((m) => m.id === kegiatan.mitra_id) ?? null)
        : null;
      penandatangan = susunPenandatanganOtomatis({
        dokumenId: dokumen.id,
        daftarPejabat: db.pejabat,
        sertakanDekan: false,
        kerjaSama: kegiatan.kerja_sama,
        mitra,
        ketuaPelaksana: ketua,
        existing: [],
      });
    }

    const panitia = db.panitia
      .filter((p) => p.kegiatan_id === kegiatan.id)
      .sort((a, b) => a.urutan - b.urutan);
    const jadwal = db.jadwal.filter((j) => j.kegiatan_id === kegiatan.id);
    const rabitem = db.rabitem
      .filter((r) => r.kegiatan_id === kegiatan.id)
      .sort((a, b) => a.urutan - b.urutan);
    const lampiran = db.lampiran
      .filter((l) => l.kegiatan_id === kegiatan.id)
      .sort((a, b) => a.urutan - b.urutan);
    const komentar = db.komentar.filter((km) => km.dokumen_id === dokumen.id);

    const bisaEdit =
      sesi.peran === "bph" ||
      (sesi.peran === "koordinator_departemen" &&
        (dokumen.status === "draft" || dokumen.status === "revisi"));

    return {
      kegiatan,
      departemenNama: dept?.nama ?? "-",
      dokumen,
      penandatangan,
      panitia,
      jadwal,
      rabitem,
      lampiran,
      komentar,
      daftarAnggota: db.anggota
        .filter((a) => a.aktif)
        .map(({ id, nama, nim, prodi, peran, departemen_id }) => ({
          id,
          nama,
          nim,
          prodi,
          peran,
          departemen_id,
        })),
      daftarPejabat: [...db.pejabat].sort((a, b) => a.urutan - b.urutan),
      daftarMitra: db.organisasi_mitra,
      bisaEdit,
    };
  }

  const supabase = await buatKlienSupabaseServer();

  const { data: kegiatan } = await supabase
    .from("kegiatan")
    .select("*")
    .eq("id", kegiatanId)
    .maybeSingle();

  if (!kegiatan) return null;

  if (
    sesi.peran === "koordinator_departemen" &&
    kegiatan.departemen_id !== sesi.departemenId
  ) {
    return null;
  }

  const { data: dokumen } = await supabase
    .from("dokumen")
    .select("*")
    .eq("kegiatan_id", kegiatan.id)
    .eq("tipe", "proposal")
    .maybeSingle();

  if (!dokumen) return null;

  const [
    { data: dept },
    { data: rowsTtd },
    { data: rowsPanitia },
    { data: rowsJadwal },
    { data: rowsRab },
    { data: rowsLampiran },
    { data: rowsKomentar },
    { data: rowsAnggota },
    { data: rowsPejabat },
    { data: rowsMitra },
  ] = await Promise.all([
    supabase
      .from("departemen")
      .select("nama")
      .eq("id", kegiatan.departemen_id)
      .maybeSingle(),
    supabase
      .from("penandatangan")
      .select("*")
      .eq("dokumen_id", dokumen.id)
      .order("urutan"),
    supabase
      .from("panitia")
      .select("*")
      .eq("kegiatan_id", kegiatan.id)
      .order("urutan"),
    supabase.from("jadwal").select("*").eq("kegiatan_id", kegiatan.id),
    supabase
      .from("rabitem")
      .select("*")
      .eq("kegiatan_id", kegiatan.id)
      .order("urutan"),
    supabase
      .from("lampiran")
      .select("*")
      .eq("kegiatan_id", kegiatan.id)
      .order("urutan"),
    supabase.from("komentar").select("*").eq("dokumen_id", dokumen.id),
    supabase
      .from("anggota")
      .select("id, nama, nim, prodi, peran, departemen_id")
      .eq("aktif", true)
      .order("nama"),
    supabase.from("pejabat").select("*").order("urutan"),
    supabase.from("organisasi_mitra").select("*").order("nama"),
  ]);

  const daftarPejabat = (rowsPejabat ?? []) as Pejabat[];
  const daftarMitra = (rowsMitra ?? []) as OrganisasiMitra[];
  const daftarAnggota = (rowsAnggota ?? []) as Pick<
    Anggota,
    "id" | "nama" | "nim" | "prodi" | "peran" | "departemen_id"
  >[];

  let penandatangan = (rowsTtd ?? []) as Penandatangan[];
  if (penandatangan.length === 0) {
    const ketua = kegiatan.ketua_pelaksana_id
      ? (daftarAnggota.find((a) => a.id === kegiatan.ketua_pelaksana_id) ?? null)
      : null;
    const mitra = kegiatan.mitra_id
      ? (daftarMitra.find((m) => m.id === kegiatan.mitra_id) ?? null)
      : null;
    penandatangan = susunPenandatanganOtomatis({
      dokumenId: dokumen.id,
      daftarPejabat,
      sertakanDekan: false,
      kerjaSama: kegiatan.kerja_sama,
      mitra,
      ketuaPelaksana: ketua,
      existing: [],
    });
  }

  const bisaEdit =
    sesi.peran === "bph" ||
    (sesi.peran === "koordinator_departemen" &&
      (dokumen.status === "draft" || dokumen.status === "revisi"));

  return {
    kegiatan: kegiatan as Kegiatan,
    departemenNama: dept?.nama ?? "-",
    dokumen: dokumen as Dokumen,
    penandatangan,
    panitia: (rowsPanitia ?? []) as Panitia[],
    jadwal: (rowsJadwal ?? []) as Jadwal[],
    rabitem: (rowsRab ?? []) as RabItem[],
    lampiran: (rowsLampiran ?? []) as Lampiran[],
    komentar: (rowsKomentar ?? []) as Komentar[],
    daftarAnggota,
    daftarPejabat,
    daftarMitra,
    bisaEdit,
  };
}

export type HasilSimpanWizard =
  | { sukses: true; diperbaruiPada: string }
  | { sukses: false; pesan: string };

async function pastikanBolehEdit(
  sesi: SesiPengguna,
  kegiatanId: string,
): Promise<
  | { ok: true; dokumenId: string; status: string; departemenId: string }
  | { ok: false; pesan: string }
> {
  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    const keg = db.kegiatan.find((k) => k.id === kegiatanId);
    if (!keg) return { ok: false, pesan: "Proker tidak ditemukan." };
    if (
      sesi.peran === "koordinator_departemen" &&
      keg.departemen_id !== sesi.departemenId
    ) {
      return { ok: false, pesan: "Anda tidak memiliki akses ke departemen ini." };
    }
    const dok = db.dokumen.find(
      (d) => d.kegiatan_id === kegiatanId && d.tipe === "proposal",
    );
    if (!dok) return { ok: false, pesan: "Dokumen tidak ditemukan." };
    if (
      sesi.peran !== "bph" &&
      dok.status !== "draft" &&
      dok.status !== "revisi"
    ) {
      return {
        ok: false,
        pesan: "Dokumen yang sudah diajukan tidak dapat diubah (BR-1).",
      };
    }
    return {
      ok: true,
      dokumenId: dok.id,
      status: dok.status,
      departemenId: keg.departemen_id,
    };
  }

  const supabase = await buatKlienSupabaseServer();
  const { data: keg } = await supabase
    .from("kegiatan")
    .select("id, departemen_id")
    .eq("id", kegiatanId)
    .maybeSingle();

  if (!keg) return { ok: false, pesan: "Proker tidak ditemukan." };
  if (
    sesi.peran === "koordinator_departemen" &&
    keg.departemen_id !== sesi.departemenId
  ) {
    return { ok: false, pesan: "Anda tidak memiliki akses ke departemen ini." };
  }

  const { data: dok } = await supabase
    .from("dokumen")
    .select("id, status")
    .eq("kegiatan_id", kegiatanId)
    .eq("tipe", "proposal")
    .maybeSingle();

  if (!dok) return { ok: false, pesan: "Dokumen tidak ditemukan." };
  if (
    sesi.peran !== "bph" &&
    dok.status !== "draft" &&
    dok.status !== "revisi"
  ) {
    return {
      ok: false,
      pesan: "Dokumen yang sudah diajukan tidak dapat diubah (BR-1).",
    };
  }

  return {
    ok: true,
    dokumenId: dok.id,
    status: dok.status,
    departemenId: keg.departemen_id,
  };
}

export async function simpanTahap1Wizard(
  sesi: SesiPengguna,
  kegiatanId: string,
  mentah: unknown,
): Promise<HasilSimpanWizard> {
  const cek = await pastikanBolehEdit(sesi, kegiatanId);
  if (!cek.ok) return { sukses: false, pesan: cek.pesan };

  const parsed = tahap1Skema.safeParse(mentah);
  if (!parsed.success) {
    return {
      sukses: false,
      pesan: parsed.error.issues[0]?.message ?? "Data Tahap 1 tidak valid.",
    };
  }

  const d = parsed.data;
  const sekarang = new Date().toISOString();

  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    const keg = db.kegiatan.find((k) => k.id === kegiatanId);
    const dok = db.dokumen.find((x) => x.id === cek.dokumenId);
    if (!keg || !dok) return { sukses: false, pesan: "Data tidak ditemukan." };

    keg.nama = d.nama;
    keg.tema = d.tema;
    keg.jenis = d.jenis;
    keg.kerja_sama = d.kerja_sama;
    keg.mitra_id = d.kerja_sama ? d.mitra_id : null;
    keg.target_peserta = d.target_peserta;
    if (d.periode) keg.periode = d.periode;
    dok.tahap_form_terakhir = Math.max(dok.tahap_form_terakhir, 1);
    dok.diperbarui_pada = sekarang;

    simpanPreviewDatabase(db);
    return { sukses: true, diperbaruiPada: sekarang };
  }

  const supabase = await buatKlienSupabaseServer();
  const { error } = await supabase
    .from("kegiatan")
    .update({
      nama: d.nama,
      tema: d.tema,
      jenis: d.jenis,
      kerja_sama: d.kerja_sama,
      mitra_id: d.kerja_sama ? d.mitra_id : null,
      target_peserta: d.target_peserta,
      ...(d.periode ? { periode: d.periode } : {}),
    })
    .eq("id", kegiatanId);

  if (error) return { sukses: false, pesan: "Gagal menyimpan Tahap 1." };
  return { sukses: true, diperbaruiPada: sekarang };
}

export async function simpanTahap2Wizard(
  sesi: SesiPengguna,
  kegiatanId: string,
  mentah: unknown,
): Promise<HasilSimpanWizard> {
  const cek = await pastikanBolehEdit(sesi, kegiatanId);
  if (!cek.ok) return { sukses: false, pesan: cek.pesan };

  const parsed = tahap2Skema.safeParse(mentah);
  if (!parsed.success) {
    return {
      sukses: false,
      pesan: parsed.error.issues[0]?.message ?? "Data Tahap 2 tidak valid.",
    };
  }

  const d = parsed.data;
  const sekarang = new Date().toISOString();

  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    const keg = db.kegiatan.find((k) => k.id === kegiatanId);
    const dok = db.dokumen.find((x) => x.id === cek.dokumenId);
    if (!keg || !dok) return { sukses: false, pesan: "Data tidak ditemukan." };

    keg.ketua_pelaksana_id = d.ketua_pelaksana_id;
    dok.tahap_form_terakhir = Math.max(dok.tahap_form_terakhir, 2);
    dok.diperbarui_pada = sekarang;

    db.penandatangan = db.penandatangan.filter(
      (p) => p.dokumen_id !== cek.dokumenId,
    );
    d.penandatangan.forEach((p, idx) => {
      db.penandatangan.push({
        id: p.id.startsWith("ttd-") ? crypto.randomUUID() : p.id,
        dokumen_id: cek.dokumenId,
        jabatan: p.jabatan,
        nama: p.nama,
        identitas: p.identitas,
        wajib: p.wajib,
        diganti_manual: p.diganti_manual,
        urutan: idx + 1,
      });
    });

    // Sinkronkan Ketua Pelaksana ke baris Panitia (BR-7: salin nama, identitas, prodi)
    const ketua = db.anggota.find((a) => a.id === d.ketua_pelaksana_id);
    if (ketua) {
      const idxKetua = db.panitia.findIndex(
        (p) =>
          p.kegiatan_id === kegiatanId &&
          p.kelompok === "inti" &&
          p.jabatan.toLowerCase() === "ketua pelaksana",
      );
      const barisKetua: Panitia = {
        id: idxKetua >= 0 ? db.panitia[idxKetua]!.id : crypto.randomUUID(),
        kegiatan_id: kegiatanId,
        anggota_id: ketua.id,
        nama: ketua.nama,
        identitas: ketua.nim ?? "",
        prodi: ketua.prodi ?? "",
        kelompok: "inti",
        sie: null,
        jabatan: "Ketua Pelaksana",
        urutan: idxKetua >= 0 ? db.panitia[idxKetua]!.urutan : 5,
        dapat_sertifikat: true,
      };
      if (idxKetua >= 0) {
        db.panitia[idxKetua] = barisKetua;
      } else {
        db.panitia.push(barisKetua);
      }
    }

    simpanPreviewDatabase(db);
    return { sukses: true, diperbaruiPada: sekarang };
  }

  const supabase = await buatKlienSupabaseServer();
  const { error: errKeg } = await supabase
    .from("kegiatan")
    .update({ ketua_pelaksana_id: d.ketua_pelaksana_id })
    .eq("id", kegiatanId);

  if (errKeg) return { sukses: false, pesan: "Gagal menyimpan Ketua Pelaksana." };

  await supabase.from("penandatangan").delete().eq("dokumen_id", cek.dokumenId);
  const { error: errTtd } = await supabase.from("penandatangan").insert(
    d.penandatangan.map((p, idx) => ({
      dokumen_id: cek.dokumenId,
      jabatan: p.jabatan,
      nama: p.nama,
      identitas: p.identitas,
      wajib: p.wajib,
      diganti_manual: p.diganti_manual,
      urutan: idx + 1,
    })),
  );

  if (errTtd) return { sukses: false, pesan: "Gagal menyimpan daftar penandatangan." };

  const { data: ketua } = await supabase
    .from("anggota")
    .select("id, nama, nim, prodi")
    .eq("id", d.ketua_pelaksana_id)
    .maybeSingle();

  if (ketua) {
    const { data: adaKetua } = await supabase
      .from("panitia")
      .select("id")
      .eq("kegiatan_id", kegiatanId)
      .eq("kelompok", "inti")
      .eq("jabatan", "Ketua Pelaksana")
      .maybeSingle();

    if (adaKetua) {
      await supabase
        .from("panitia")
        .update({
          anggota_id: ketua.id,
          nama: ketua.nama,
          identitas: ketua.nim ?? "",
          prodi: ketua.prodi ?? "",
        })
        .eq("id", adaKetua.id);
    } else {
      await supabase.from("panitia").insert({
        kegiatan_id: kegiatanId,
        anggota_id: ketua.id,
        nama: ketua.nama,
        identitas: ketua.nim ?? "",
        prodi: ketua.prodi ?? "",
        kelompok: "inti",
        sie: null,
        jabatan: "Ketua Pelaksana",
        urutan: 5,
        dapat_sertifikat: true,
      });
    }
  }

  await supabase
    .from("dokumen")
    .update({ tahap_form_terakhir: 2 })
    .eq("id", cek.dokumenId);

  return { sukses: true, diperbaruiPada: sekarang };
}

export async function simpanTahap3Wizard(
  sesi: SesiPengguna,
  kegiatanId: string,
  mentah: unknown,
): Promise<HasilSimpanWizard> {
  const cek = await pastikanBolehEdit(sesi, kegiatanId);
  if (!cek.ok) return { sukses: false, pesan: cek.pesan };

  const parsed = tahap3Skema.safeParse(mentah);
  if (!parsed.success) {
    return {
      sukses: false,
      pesan: parsed.error.issues[0]?.message ?? "Data Tahap 3 tidak valid.",
    };
  }

  const d = parsed.data;
  const sekarang = new Date().toISOString();

  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    const keg = db.kegiatan.find((k) => k.id === kegiatanId);
    const dok = db.dokumen.find((x) => x.id === cek.dokumenId);
    if (!keg || !dok) return { sukses: false, pesan: "Data tidak ditemukan." };

    keg.target_peserta = d.target_peserta;
    dok.isi = {
      latar_belakang: d.latar_belakang,
      tujuan: d.tujuan,
      sasaran: d.sasaran,
    };
    dok.tahap_form_terakhir = Math.max(dok.tahap_form_terakhir, 3);
    dok.diperbarui_pada = sekarang;

    simpanPreviewDatabase(db);
    return { sukses: true, diperbaruiPada: sekarang };
  }

  const supabase = await buatKlienSupabaseServer();
  const [{ error: errKeg }, { error: errDok }] = await Promise.all([
    supabase
      .from("kegiatan")
      .update({ target_peserta: d.target_peserta })
      .eq("id", kegiatanId),
    supabase
      .from("dokumen")
      .update({
        isi: {
          latar_belakang: d.latar_belakang,
          tujuan: d.tujuan,
          sasaran: d.sasaran,
        },
        tahap_form_terakhir: 3,
      })
      .eq("id", cek.dokumenId),
  ]);

  if (errKeg || errDok) {
    return { sukses: false, pesan: "Gagal menyimpan Tahap 3." };
  }
  return { sukses: true, diperbaruiPada: sekarang };
}

export async function simpanTahap4Wizard(
  sesi: SesiPengguna,
  kegiatanId: string,
  mentah: unknown,
): Promise<HasilSimpanWizard> {
  const cek = await pastikanBolehEdit(sesi, kegiatanId);
  if (!cek.ok) return { sukses: false, pesan: cek.pesan };

  const parsed = tahap4Skema.safeParse(mentah);
  if (!parsed.success) {
    return {
      sukses: false,
      pesan: parsed.error.issues[0]?.message ?? "Data Tahap 4 tidak valid.",
    };
  }

  const d = parsed.data;
  const sekarang = new Date().toISOString();

  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    const dok = db.dokumen.find((x) => x.id === cek.dokumenId);
    if (!dok) return { sukses: false, pesan: "Dokumen tidak ditemukan." };

    db.jadwal = db.jadwal.filter(
      (j) => !(j.kegiatan_id === kegiatanId && j.jenis === "pelaksanaan"),
    );

    for (const baris of d.jadwal_pelaksanaan) {
      db.jadwal.push({
        id: baris.id.startsWith("baru-") ? crypto.randomUUID() : baris.id,
        kegiatan_id: kegiatanId,
        jenis: "pelaksanaan",
        tanggal: baris.tanggal,
        jam_mulai: baris.jam_mulai,
        jam_selesai: baris.jam_selesai,
        tempat: baris.tempat,
        acara: "Pelaksanaan Utama",
        keterangan: null,
        pj_panitia_id: null,
        pj_manual: null,
      });
    }

    dok.tahap_form_terakhir = Math.max(dok.tahap_form_terakhir, 4);
    dok.diperbarui_pada = sekarang;

    simpanPreviewDatabase(db);
    return { sukses: true, diperbaruiPada: sekarang };
  }

  const supabase = await buatKlienSupabaseServer();
  await supabase
    .from("jadwal")
    .delete()
    .eq("kegiatan_id", kegiatanId)
    .eq("jenis", "pelaksanaan");

  const { error } = await supabase.from("jadwal").insert(
    d.jadwal_pelaksanaan.map((baris) => ({
      kegiatan_id: kegiatanId,
      jenis: "pelaksanaan" as const,
      tanggal: baris.tanggal,
      jam_mulai: baris.jam_mulai,
      jam_selesai: baris.jam_selesai,
      tempat: baris.tempat,
      acara: "Pelaksanaan Utama",
    })),
  );

  if (error) return { sukses: false, pesan: "Gagal menyimpan jadwal pelaksanaan." };

  await supabase
    .from("dokumen")
    .update({ tahap_form_terakhir: 4 })
    .eq("id", cek.dokumenId);

  return { sukses: true, diperbaruiPada: sekarang };
}

export async function simpanTahap5Wizard(
  sesi: SesiPengguna,
  kegiatanId: string,
  mentah: unknown,
): Promise<HasilSimpanWizard> {
  const cek = await pastikanBolehEdit(sesi, kegiatanId);
  if (!cek.ok) return { sukses: false, pesan: cek.pesan };

  const parsed = tahap5Skema.safeParse(mentah);
  if (!parsed.success) {
    return {
      sukses: false,
      pesan: parsed.error.issues[0]?.message ?? "Data Tahap 5 tidak valid.",
    };
  }

  const d = parsed.data;
  const sekarang = new Date().toISOString();
  const bolehUbahSteering = sesi.peran === "bph";

  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    const dok = db.dokumen.find((x) => x.id === cek.dokumenId);
    if (!dok) return { sukses: false, pesan: "Dokumen tidak ditemukan." };

    // BR-3: Pimpinan dan steering terkunci untuk Departemen
    const terkunci = db.panitia.filter(
      (p) =>
        p.kegiatan_id === kegiatanId &&
        (p.kelompok === "pimpinan" || p.kelompok === "steering"),
    );

    const barisBaru = d.panitia
      .filter((p) =>
        bolehUbahSteering
          ? true
          : p.kelompok !== "pimpinan" && p.kelompok !== "steering",
      )
      .map((p, idx) => {
        const anggota = p.anggota_id
          ? db.anggota.find((a) => a.id === p.anggota_id)
          : null;
        return {
          id: p.id.startsWith("pan-") ? crypto.randomUUID() : p.id,
          kegiatan_id: kegiatanId,
          anggota_id: p.anggota_id,
          nama: anggota ? anggota.nama : p.nama,
          identitas: anggota ? (anggota.nim ?? p.identitas) : p.identitas,
          prodi: anggota ? (anggota.prodi ?? p.prodi) : p.prodi,
          kelompok: p.kelompok,
          sie: p.kelompok === "sie" ? p.sie : null,
          jabatan: p.jabatan,
          urutan: p.urutan || idx + 1,
          dapat_sertifikat: p.dapat_sertifikat,
        } satisfies Panitia;
      });

    db.panitia = [
      ...db.panitia.filter((p) => p.kegiatan_id !== kegiatanId),
      ...(bolehUbahSteering ? [] : terkunci),
      ...barisBaru,
    ];

    dok.tahap_form_terakhir = Math.max(dok.tahap_form_terakhir, 5);
    dok.diperbarui_pada = sekarang;

    simpanPreviewDatabase(db);
    return { sukses: true, diperbaruiPada: sekarang };
  }

  const supabase = await buatKlienSupabaseServer();
  const barisUntukSimpan = d.panitia.filter((p) =>
    bolehUbahSteering
      ? true
      : p.kelompok !== "pimpinan" && p.kelompok !== "steering",
  );

  if (bolehUbahSteering) {
    await supabase.from("panitia").delete().eq("kegiatan_id", kegiatanId);
  } else {
    await supabase
      .from("panitia")
      .delete()
      .eq("kegiatan_id", kegiatanId)
      .in("kelompok", ["inti", "sie"]);
  }

  if (barisUntukSimpan.length > 0) {
    const { error } = await supabase.from("panitia").insert(
      barisUntukSimpan.map((p, idx) => ({
        kegiatan_id: kegiatanId,
        anggota_id: p.anggota_id,
        nama: p.nama,
        identitas: p.identitas,
        prodi: p.prodi,
        kelompok: p.kelompok,
        sie: p.kelompok === "sie" ? p.sie : null,
        jabatan: p.jabatan,
        urutan: p.urutan || idx + 1,
        dapat_sertifikat: p.dapat_sertifikat,
      })),
    );
    if (error) return { sukses: false, pesan: "Gagal menyimpan susunan panitia." };
  }

  await supabase
    .from("dokumen")
    .update({ tahap_form_terakhir: 5 })
    .eq("id", cek.dokumenId);

  return { sukses: true, diperbaruiPada: sekarang };
}

export async function catatTahapFormWizard(
  sesi: SesiPengguna,
  kegiatanId: string,
  tahap: number,
): Promise<HasilSimpanWizard> {
  const cek = await pastikanBolehEdit(sesi, kegiatanId);
  if (!cek.ok) return { sukses: false, pesan: cek.pesan };

  const aman = Math.min(10, Math.max(1, Math.trunc(tahap)));
  const sekarang = new Date().toISOString();

  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    const dok = db.dokumen.find((x) => x.id === cek.dokumenId);
    if (dok) {
      dok.tahap_form_terakhir = aman;
      dok.diperbarui_pada = sekarang;
      simpanPreviewDatabase(db);
    }
    return { sukses: true, diperbaruiPada: sekarang };
  }

  const supabase = await buatKlienSupabaseServer();
  await supabase
    .from("dokumen")
    .update({ tahap_form_terakhir: aman })
    .eq("id", cek.dokumenId);

  return { sukses: true, diperbaruiPada: sekarang };
}
