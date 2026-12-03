import crypto from "node:crypto";
import type { SesiPengguna } from "@/lib/auth/skema";
import { bacaPreviewDatabase, simpanPreviewDatabase } from "@/lib/data/preview-store";
import { ambilDataWizardProposal } from "@/lib/data/wizard";
import type { DataWizardProposal } from "@/lib/data/wizard-helpers";
import { apakahSupabaseTerkonfigurasi } from "@/lib/supabase/env";
import { buatKlienSupabaseServer } from "@/lib/supabase/server";
import type {
  DokumenVersi,
  Komentar,
  Notifikasi,
  PeranAnggota,
  Persetujuan,
  RiwayatAktivitas,
  StatusDokumen,
  TahapPersetujuan,
} from "@/lib/types/database";
import {
  balasKomentarSkema,
  simulasiKeputusanSkema,
  simulasiRevisiSkema,
} from "@/lib/validators/komentar";

export interface KomentarDenganPenulis extends Komentar {
  penulisNama: string;
  penulisPeran: PeranAnggota | null;
}

export interface VersiDenganPengaju extends DokumenVersi {
  pengajuNama: string;
}

export interface RiwayatDenganPelaku extends RiwayatAktivitas {
  pelakuNama: string;
}

export interface DetailProkerLengkap {
  proposal: DataWizardProposal;
  versiRiwayat: VersiDenganPengaju[];
  komentar: KomentarDenganPenulis[];
  riwayatAktivitas: RiwayatDenganPelaku[];
  persetujuan: Persetujuan[];
}

export async function ambilDetailProker(
  sesi: SesiPengguna,
  kegiatanId: string,
): Promise<DetailProkerLengkap | null> {
  const proposal = await ambilDataWizardProposal(sesi, kegiatanId);
  if (!proposal) return null;

  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    const petaAnggota = new Map(db.anggota.map((a) => [a.id, a]));

    const versiRiwayat: VersiDenganPengaju[] = db.dokumen_versi
      .filter((v) => v.dokumen_id === proposal.dokumen.id)
      .sort((a, b) => b.versi - a.versi)
      .map((v) => ({
        ...v,
        pengajuNama: petaAnggota.get(v.diajukan_oleh)?.nama ?? "Pengurus",
      }));

    const komentar: KomentarDenganPenulis[] = db.komentar
      .filter((k) => k.dokumen_id === proposal.dokumen.id)
      .map((k) => {
        const penulis = petaAnggota.get(k.penulis_id);
        return {
          ...k,
          penulisNama: penulis?.nama ?? "Pengurus",
          penulisPeran: penulis?.peran ?? null,
        };
      });

    const riwayatAktivitas: RiwayatDenganPelaku[] = db.riwayat_aktivitas
      .filter((r) => r.kegiatan_id === kegiatanId)
      .sort(
        (a, b) => new Date(b.waktu).getTime() - new Date(a.waktu).getTime(),
      )
      .map((r) => ({
        ...r,
        pelakuNama: petaAnggota.get(r.pelaku_id)?.nama ?? "Pengurus",
      }));

    const persetujuan = db.persetujuan
      .filter((p) => p.dokumen_id === proposal.dokumen.id)
      .sort(
        (a, b) => new Date(b.waktu).getTime() - new Date(a.waktu).getTime(),
      );

    return {
      proposal,
      versiRiwayat,
      komentar,
      riwayatAktivitas,
      persetujuan,
    };
  }

  const supabase = await buatKlienSupabaseServer();
  const [
    { data: rowsVersi },
    { data: rowsKomentar },
    { data: rowsRiwayat },
    { data: rowsPersetujuan },
    { data: rowsAnggota },
  ] = await Promise.all([
    supabase
      .from("dokumen_versi")
      .select("*")
      .eq("dokumen_id", proposal.dokumen.id)
      .order("versi", { ascending: false }),
    supabase
      .from("komentar")
      .select("*")
      .eq("dokumen_id", proposal.dokumen.id),
    supabase
      .from("riwayat_aktivitas")
      .select("*")
      .eq("kegiatan_id", kegiatanId)
      .order("waktu", { ascending: false }),
    supabase
      .from("persetujuan")
      .select("*")
      .eq("dokumen_id", proposal.dokumen.id)
      .order("waktu", { ascending: false }),
    supabase.from("anggota").select("id, nama, peran"),
  ]);

  const petaAnggota = new Map(
    (rowsAnggota ?? []).map((a) => [
      a.id as string,
      { nama: a.nama as string, peran: a.peran as PeranAnggota },
    ]),
  );

  return {
    proposal,
    versiRiwayat: ((rowsVersi ?? []) as DokumenVersi[]).map((v) => ({
      ...v,
      pengajuNama: petaAnggota.get(v.diajukan_oleh)?.nama ?? "Pengurus",
    })),
    komentar: ((rowsKomentar ?? []) as Komentar[]).map((k) => ({
      ...k,
      penulisNama: petaAnggota.get(k.penulis_id)?.nama ?? "Pengurus",
      penulisPeran: petaAnggota.get(k.penulis_id)?.peran ?? null,
    })),
    riwayatAktivitas: ((rowsRiwayat ?? []) as RiwayatAktivitas[]).map((r) => ({
      ...r,
      pelakuNama: petaAnggota.get(r.pelaku_id)?.nama ?? "Pengurus",
    })),
    persetujuan: (rowsPersetujuan ?? []) as Persetujuan[],
  };
}

export async function balasKomentarProposal(
  sesi: SesiPengguna,
  mentah: unknown,
): Promise<{ sukses: true } | { sukses: false; pesan: string }> {
  const parsed = balasKomentarSkema.safeParse(mentah);
  if (!parsed.success) {
    return {
      sukses: false,
      pesan: parsed.error.issues[0]?.message ?? "Balasan tidak valid.",
    };
  }

  const { dokumenId, indukId, isi } = parsed.data;

  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    const dok = db.dokumen.find((d) => d.id === dokumenId);
    if (!dok) return { sukses: false, pesan: "Dokumen tidak ditemukan." };
    const keg = db.kegiatan.find((k) => k.id === dok.kegiatan_id);
    if (!keg) return { sukses: false, pesan: "Kegiatan tidak ditemukan." };

    if (
      sesi.peran === "koordinator_departemen" &&
      keg.departemen_id !== sesi.departemenId
    ) {
      return { sukses: false, pesan: "Tidak memiliki akses ke proker ini." };
    }

    db.komentar.push({
      id: crypto.randomUUID(),
      dokumen_id: dokumenId,
      versi: dok.versi,
      penulis_id: sesi.anggotaId,
      bagian: "Balasan",
      isi,
      selesai: false,
      induk_id: indukId,
    });

    db.riwayat_aktivitas.unshift({
      id: crypto.randomUUID(),
      kegiatan_id: keg.id,
      dokumen_id: dokumenId,
      pelaku_id: sesi.anggotaId,
      aksi: "balas_komentar",
      detail: { isi },
      waktu: new Date().toISOString(),
    });

    simpanPreviewDatabase(db);
    return { sukses: true };
  }

  const supabase = await buatKlienSupabaseServer();
  const { data: dok } = await supabase
    .from("dokumen")
    .select("id, kegiatan_id, versi")
    .eq("id", dokumenId)
    .maybeSingle();
  if (!dok) return { sukses: false, pesan: "Dokumen tidak ditemukan." };

  const { error } = await supabase.from("komentar").insert({
    dokumen_id: dokumenId,
    versi: dok.versi,
    penulis_id: sesi.anggotaId,
    bagian: "Balasan",
    isi,
    selesai: false,
    induk_id: indukId,
  });

  if (error) return { sukses: false, pesan: "Gagal mengirim balasan komentar." };

  await supabase.from("riwayat_aktivitas").insert({
    kegiatan_id: dok.kegiatan_id,
    dokumen_id: dokumenId,
    pelaku_id: sesi.anggotaId,
    aksi: "balas_komentar",
    detail: { isi },
  });

  return { sukses: true };
}

export async function tandaiKomentarSelesai(
  sesi: SesiPengguna,
  komentarId: string,
  selesai: boolean,
): Promise<{ sukses: true } | { sukses: false; pesan: string }> {
  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    const km = db.komentar.find((k) => k.id === komentarId);
    if (!km) return { sukses: false, pesan: "Komentar tidak ditemukan." };
    const dok = db.dokumen.find((d) => d.id === km.dokumen_id);
    const keg = dok ? db.kegiatan.find((k) => k.id === dok.kegiatan_id) : null;
    if (!dok || !keg) return { sukses: false, pesan: "Proker tidak ditemukan." };

    if (
      sesi.peran === "koordinator_departemen" &&
      keg.departemen_id !== sesi.departemenId
    ) {
      return { sukses: false, pesan: "Tidak memiliki akses." };
    }

    km.selesai = selesai;
    db.riwayat_aktivitas.unshift({
      id: crypto.randomUUID(),
      kegiatan_id: keg.id,
      dokumen_id: dok.id,
      pelaku_id: sesi.anggotaId,
      aksi: "tandai_komentar",
      detail: { bagian: km.bagian, selesai },
      waktu: new Date().toISOString(),
    });

    simpanPreviewDatabase(db);
    return { sukses: true };
  }

  const supabase = await buatKlienSupabaseServer();
  const { data: km } = await supabase
    .from("komentar")
    .select("id, dokumen_id, bagian")
    .eq("id", komentarId)
    .maybeSingle();
  if (!km) return { sukses: false, pesan: "Komentar tidak ditemukan." };

  const { error } = await supabase
    .from("komentar")
    .update({ selesai })
    .eq("id", komentarId);
  if (error) return { sukses: false, pesan: "Gagal memperbarui status komentar." };

  const { data: dok } = await supabase
    .from("dokumen")
    .select("kegiatan_id")
    .eq("id", km.dokumen_id)
    .maybeSingle();

  if (dok) {
    await supabase.from("riwayat_aktivitas").insert({
      kegiatan_id: dok.kegiatan_id,
      dokumen_id: km.dokumen_id,
      pelaku_id: sesi.anggotaId,
      aksi: "tandai_komentar",
      detail: { bagian: km.bagian, selesai },
    });
  }

  return { sukses: true };
}

export async function ambilNotifikasiPengguna(
  sesi: SesiPengguna,
): Promise<Notifikasi[]> {
  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    return db.notifikasi
      .filter((n) => n.penerima_id === sesi.anggotaId)
      .sort(
        (a, b) => new Date(b.waktu).getTime() - new Date(a.waktu).getTime(),
      )
      .slice(0, 20);
  }

  const supabase = await buatKlienSupabaseServer();
  const { data } = await supabase
    .from("notifikasi")
    .select("*")
    .eq("penerima_id", sesi.anggotaId)
    .order("waktu", { ascending: false })
    .limit(20);

  return (data ?? []) as Notifikasi[];
}

export async function tandaiNotifikasiDibaca(
  sesi: SesiPengguna,
  notifikasiId?: string,
): Promise<void> {
  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    for (const n of db.notifikasi) {
      if (n.penerima_id !== sesi.anggotaId) continue;
      if (!notifikasiId || n.id === notifikasiId) {
        n.dibaca = true;
      }
    }
    simpanPreviewDatabase(db);
    return;
  }

  const supabase = await buatKlienSupabaseServer();
  let query = supabase
    .from("notifikasi")
    .update({ dibaca: true })
    .eq("penerima_id", sesi.anggotaId);

  if (notifikasiId) {
    query = query.eq("id", notifikasiId);
  }
  await query;
}

/* ============================================================================
 * PANEL SIMULASI DEV (PRD 7.7 — Hanya non-produksi)
 * ==========================================================================*/

export interface ItemSimulasiProker {
  kegiatanId: string;
  dokumenId: string;
  nama: string;
  departemenNama: string;
  status: StatusDokumen;
  tahap: TahapPersetujuan;
  versi: number;
}

export async function ambilDaftarProkerSimulasi(): Promise<ItemSimulasiProker[]> {
  if (process.env.NODE_ENV === "production") return [];

  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    return db.kegiatan
      .map((k) => {
        const dok = db.dokumen.find(
          (d) => d.kegiatan_id === k.id && d.tipe === "proposal",
        );
        if (!dok) return null;
        const dept = db.departemen.find((dp) => dp.id === k.departemen_id);
        return {
          kegiatanId: k.id,
          dokumenId: dok.id,
          nama: k.nama,
          departemenNama: dept?.nama ?? "-",
          status: dok.status,
          tahap: dok.tahap,
          versi: dok.versi,
        } satisfies ItemSimulasiProker;
      })
      .filter((x): x is ItemSimulasiProker => x !== null);
  }

  const supabase = await buatKlienSupabaseServer();
  const { data } = await supabase
    .from("kegiatan")
    .select(
      "id, nama, departemen:departemen_id(nama), dokumen(id, tipe, status, tahap, versi)",
    );

  return (data ?? [])
    .map((row) => {
      const docs = (row.dokumen ?? []) as Array<{
        id: string;
        tipe: string;
        status: StatusDokumen;
        tahap: TahapPersetujuan;
        versi: number;
      }>;
      const dok = docs.find((d) => d.tipe === "proposal");
      if (!dok) return null;
      const relDept = row.departemen as unknown as
        | { nama: string }
        | { nama: string }[]
        | null;
      const departemenNama = Array.isArray(relDept)
        ? (relDept[0]?.nama ?? "-")
        : (relDept?.nama ?? "-");

      return {
        kegiatanId: row.id as string,
        dokumenId: dok.id,
        nama: row.nama as string,
        departemenNama,
        status: dok.status,
        tahap: dok.tahap,
        versi: dok.versi,
      } satisfies ItemSimulasiProker;
    })
    .filter((x): x is ItemSimulasiProker => x !== null);
}

export async function jalankanSimulasiBph(
  mentah: unknown,
): Promise<{ sukses: true; pesan: string } | { sukses: false; pesan: string }> {
  if (process.env.NODE_ENV === "production") {
    return { sukses: false, pesan: "Panel simulasi dinonaktifkan di produksi." };
  }

  const parsed = simulasiKeputusanSkema.safeParse(mentah);
  if (!parsed.success) {
    return {
      sukses: false,
      pesan: parsed.error.issues[0]?.message ?? "Data simulasi tidak valid.",
    };
  }

  const { kegiatanId, keputusan, bagian, isi } = parsed.data;

  if (keputusan === "revisi") {
    const cekRev = simulasiRevisiSkema.safeParse({
      kegiatanId,
      bagian,
      isi,
    });
    if (!cekRev.success) {
      return {
        sukses: false,
        pesan: cekRev.error.issues[0]?.message ?? "Isi komentar revisi wajib diisi.",
      };
    }
  }

  const sekarang = new Date().toISOString();

  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    const keg = db.kegiatan.find((k) => k.id === kegiatanId);
    const dok = db.dokumen.find(
      (d) => d.kegiatan_id === kegiatanId && d.tipe === "proposal",
    );
    if (!keg || !dok) {
      return { sukses: false, pesan: "Proker atau dokumen tidak ditemukan." };
    }

    const bph =
      db.anggota.find((a) => a.peran === "bph" && a.aktif) ?? db.anggota[0];
    if (!bph) return { sukses: false, pesan: "Akun BPH contoh tidak ada." };

    const penerimaSet = new Set<string>([keg.dibuat_oleh]);
    for (const a of db.anggota) {
      if (
        a.peran === "koordinator_departemen" &&
        a.departemen_id === keg.departemen_id
      ) {
        penerimaSet.add(a.id);
      }
    }

    if (keputusan === "revisi") {
      db.komentar.push({
        id: crypto.randomUUID(),
        dokumen_id: dok.id,
        versi: dok.versi,
        penulis_id: bph.id,
        bagian: bagian || "Umum",
        isi: isi || "",
        selesai: false,
        induk_id: null,
      });

      dok.status = "revisi";
      dok.tahap = "bph";
      dok.diperbarui_pada = sekarang;

      db.persetujuan.push({
        id: crypto.randomUUID(),
        dokumen_id: dok.id,
        versi: Math.max(1, dok.versi),
        tahap: "bph",
        penyetuju_id: bph.id,
        keputusan: "revisi",
        waktu: sekarang,
      });

      db.riwayat_aktivitas.unshift({
        id: crypto.randomUUID(),
        kegiatan_id: keg.id,
        dokumen_id: dok.id,
        pelaku_id: bph.id,
        aksi: "meminta_revisi",
        detail: { bagian, isi, versi: dok.versi },
        waktu: sekarang,
      });

      for (const penerimaId of penerimaSet) {
        db.notifikasi.unshift({
          id: crypto.randomUUID(),
          penerima_id: penerimaId,
          kegiatan_id: keg.id,
          jenis: "revisi_diminta",
          pesan: `BPH meminta revisi pada ${keg.nama} (${bagian}).`,
          dibaca: false,
          waktu: sekarang,
        });
      }

      simpanPreviewDatabase(db);
      return {
        sukses: true,
        pesan: `Simulasi BPH: status "${keg.nama}" diubah menjadi Perlu Revisi dan form dibuka kembali.`,
      };
    }

    // Disetujui
    dok.status = "disetujui";
    dok.diperbarui_pada = sekarang;

    db.persetujuan.push({
      id: crypto.randomUUID(),
      dokumen_id: dok.id,
      versi: Math.max(1, dok.versi),
      tahap: "bph",
      penyetuju_id: bph.id,
      keputusan: "disetujui",
      waktu: sekarang,
    });

    db.riwayat_aktivitas.unshift({
      id: crypto.randomUUID(),
      kegiatan_id: keg.id,
      dokumen_id: dok.id,
      pelaku_id: bph.id,
      aksi: "menyetujui_proposal",
      detail: { versi: dok.versi },
      waktu: sekarang,
    });

    for (const penerimaId of penerimaSet) {
      db.notifikasi.unshift({
        id: crypto.randomUUID(),
        penerima_id: penerimaId,
        kegiatan_id: keg.id,
        jenis: "disetujui",
        pesan: `Proposal ${keg.nama} (v${dok.versi}) telah disetujui BPH.`,
        dibaca: false,
        waktu: sekarang,
      });
    }

    simpanPreviewDatabase(db);
    return {
      sukses: true,
      pesan: `Simulasi BPH: proposal "${keg.nama}" disetujui.`,
    };
  }

  const supabase = await buatKlienSupabaseServer();
  const { data: keg } = await supabase
    .from("kegiatan")
    .select("id, nama, departemen_id, dibuat_oleh")
    .eq("id", kegiatanId)
    .maybeSingle();
  const { data: dok } = await supabase
    .from("dokumen")
    .select("id, versi")
    .eq("kegiatan_id", kegiatanId)
    .eq("tipe", "proposal")
    .maybeSingle();
  const { data: bph } = await supabase
    .from("anggota")
    .select("id")
    .eq("peran", "bph")
    .eq("aktif", true)
    .limit(1)
    .maybeSingle();

  if (!keg || !dok || !bph) {
    return { sukses: false, pesan: "Data proker atau akun BPH tidak ditemukan." };
  }

  if (keputusan === "revisi") {
    await supabase.from("komentar").insert({
      dokumen_id: dok.id,
      versi: dok.versi,
      penulis_id: bph.id,
      bagian: bagian || "Umum",
      isi: isi || "",
      selesai: false,
    });
    await supabase
      .from("dokumen")
      .update({ status: "revisi", tahap: "bph" })
      .eq("id", dok.id);
    await supabase.from("persetujuan").insert({
      dokumen_id: dok.id,
      versi: Math.max(1, dok.versi),
      tahap: "bph",
      penyetuju_id: bph.id,
      keputusan: "revisi",
    });
    await supabase.from("riwayat_aktivitas").insert({
      kegiatan_id: keg.id,
      dokumen_id: dok.id,
      pelaku_id: bph.id,
      aksi: "meminta_revisi",
      detail: { bagian, isi, versi: dok.versi },
    });
    await supabase.from("notifikasi").insert({
      penerima_id: keg.dibuat_oleh,
      kegiatan_id: keg.id,
      jenis: "revisi_diminta",
      pesan: `BPH meminta revisi pada ${keg.nama} (${bagian}).`,
    });
    return {
      sukses: true,
      pesan: `Simulasi BPH: status "${keg.nama}" diubah menjadi Perlu Revisi.`,
    };
  }

  await supabase
    .from("dokumen")
    .update({ status: "disetujui" })
    .eq("id", dok.id);
  await supabase.from("persetujuan").insert({
    dokumen_id: dok.id,
    versi: Math.max(1, dok.versi),
    tahap: "bph",
    penyetuju_id: bph.id,
    keputusan: "disetujui",
  });
  await supabase.from("riwayat_aktivitas").insert({
    kegiatan_id: keg.id,
    dokumen_id: dok.id,
    pelaku_id: bph.id,
    aksi: "menyetujui_proposal",
    detail: { versi: dok.versi },
  });
  await supabase.from("notifikasi").insert({
    penerima_id: keg.dibuat_oleh,
    kegiatan_id: keg.id,
    jenis: "disetujui",
    pesan: `Proposal ${keg.nama} (v${dok.versi}) telah disetujui BPH.`,
  });

  return {
    sukses: true,
    pesan: `Simulasi BPH: proposal "${keg.nama}" disetujui.`,
  };
}
