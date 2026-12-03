import crypto from "node:crypto";
import type { SesiPengguna } from "@/lib/auth/skema";
import { bacaPreviewDatabase, simpanPreviewDatabase } from "@/lib/data/preview-store";
import {
  hitungRingkasanProker,
  saringDaftarProker,
  type FilterStatusDashboard,
  type RingkasanKartuDashboard,
  type RingkasanProkerItem,
} from "@/lib/data/proker-helpers";
import { apakahSupabaseTerkonfigurasi } from "@/lib/supabase/env";
import { buatKlienSupabaseServer } from "@/lib/supabase/server";
import type {
  JenisKegiatan,
  OrganisasiMitra,
  StatusDokumen,
  TahapPersetujuan,
} from "@/lib/types/database";
import { kegiatanSkema } from "@/lib/validators/skema";

export {
  hitungRingkasanProker,
  saringDaftarProker,
  type FilterStatusDashboard,
  type RingkasanKartuDashboard,
  type RingkasanProkerItem,
};

export async function ambilDataDashboard(sesi: SesiPengguna): Promise<{
  daftarProker: RingkasanProkerItem[];
  ringkasan: RingkasanKartuDashboard;
  daftarMitra: OrganisasiMitra[];
}> {
  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();

    // BR-2: koordinator_departemen hanya melihat proker departemennya sendiri
    const kegiatanTersaring = db.kegiatan.filter((k) => {
      if (sesi.peran === "koordinator_departemen") {
        return k.departemen_id === sesi.departemenId;
      }
      return true;
    });

    const daftarProker: RingkasanProkerItem[] = kegiatanTersaring
      .map((k) => {
        const dok = db.dokumen.find(
          (d) => d.kegiatan_id === k.id && d.tipe === "proposal",
        );
        if (!dok) return null;
        const dept = db.departemen.find((dp) => dp.id === k.departemen_id);
        const komentarBelum = db.komentar.filter(
          (km) => km.dokumen_id === dok.id && !km.selesai && km.induk_id === null,
        ).length;

        return {
          kegiatanId: k.id,
          dokumenId: dok.id,
          departemenId: k.departemen_id,
          departemenNama: dept?.nama ?? "-",
          nama: k.nama,
          tema: k.tema,
          jenis: k.jenis,
          kerjaSama: k.kerja_sama,
          status: dok.status,
          tahap: dok.tahap,
          versi: dok.versi,
          tahapFormTerakhir: dok.tahap_form_terakhir,
          diperbaruiPada: dok.diperbarui_pada,
          komentarBelumSelesai: komentarBelum,
        } satisfies RingkasanProkerItem;
      })
      .filter((x): x is RingkasanProkerItem => x !== null)
      .sort(
        (a, b) =>
          new Date(b.diperbaruiPada).getTime() -
          new Date(a.diperbaruiPada).getTime(),
      );

    return {
      daftarProker,
      ringkasan: hitungRingkasanProker(daftarProker),
      daftarMitra: db.organisasi_mitra,
    };
  }

  const supabase = await buatKlienSupabaseServer();

  let queryKegiatan = supabase
    .from("kegiatan")
    .select(
      `
      id,
      departemen_id,
      nama,
      tema,
      jenis,
      kerja_sama,
      departemen:departemen_id(nama),
      dokumen(id, tipe, versi, status, tahap, tahap_form_terakhir, diperbarui_pada)
    `,
    );

  if (sesi.peran === "koordinator_departemen" && sesi.departemenId) {
    queryKegiatan = queryKegiatan.eq("departemen_id", sesi.departemenId);
  }

  const [{ data: rowsKegiatan }, { data: rowsMitra }] = await Promise.all([
    queryKegiatan,
    supabase.from("organisasi_mitra").select("id, nama, nama_ketua, identitas").order("nama"),
  ]);

  const dokumenIds: string[] = [];
  const mentah = (rowsKegiatan ?? []).map((row) => {
    const docs = (row.dokumen ?? []) as Array<{
      id: string;
      tipe: string;
      versi: number;
      status: StatusDokumen;
      tahap: TahapPersetujuan;
      tahap_form_terakhir: number;
      diperbarui_pada: string;
    }>;
    const dokProposal = docs.find((d) => d.tipe === "proposal");
    if (dokProposal) dokumenIds.push(dokProposal.id);
    const relDept = row.departemen as unknown as
      | { nama: string }
      | { nama: string }[]
      | null;
    const deptNama = Array.isArray(relDept)
      ? (relDept[0]?.nama ?? "-")
      : (relDept?.nama ?? "-");

    return { row, dokProposal, deptNama };
  });

  const hitungKomentar = new Map<string, number>();
  if (dokumenIds.length > 0) {
    const { data: rowsKomentar } = await supabase
      .from("komentar")
      .select("dokumen_id")
      .in("dokumen_id", dokumenIds)
      .eq("selesai", false)
      .is("induk_id", null);

    for (const k of rowsKomentar ?? []) {
      hitungKomentar.set(
        k.dokumen_id,
        (hitungKomentar.get(k.dokumen_id) ?? 0) + 1,
      );
    }
  }

  const daftarProker: RingkasanProkerItem[] = mentah
    .filter((m) => Boolean(m.dokProposal))
    .map(({ row, dokProposal, deptNama }) => ({
      kegiatanId: row.id as string,
      dokumenId: dokProposal!.id,
      departemenId: row.departemen_id as string,
      departemenNama: deptNama,
      nama: row.nama as string,
      tema: row.tema as string,
      jenis: row.jenis as JenisKegiatan,
      kerjaSama: Boolean(row.kerja_sama),
      status: dokProposal!.status,
      tahap: dokProposal!.tahap,
      versi: dokProposal!.versi,
      tahapFormTerakhir: dokProposal!.tahap_form_terakhir,
      diperbaruiPada: dokProposal!.diperbarui_pada,
      komentarBelumSelesai: hitungKomentar.get(dokProposal!.id) ?? 0,
    }))
    .sort(
      (a, b) =>
        new Date(b.diperbaruiPada).getTime() -
        new Date(a.diperbaruiPada).getTime(),
    );

  return {
    daftarProker,
    ringkasan: hitungRingkasanProker(daftarProker),
    daftarMitra: (rowsMitra ?? []) as OrganisasiMitra[],
  };
}

export async function buatProkerBaru(
  sesi: SesiPengguna,
  mentah: unknown,
): Promise<{ sukses: true; kegiatanId: string } | { sukses: false; pesan: string }> {
  const parsed = kegiatanSkema.safeParse(mentah);
  if (!parsed.success) {
    return {
      sukses: false,
      pesan: parsed.error.issues[0]?.message ?? "Data proker tidak valid.",
    };
  }

  const data = parsed.data;

  if (!apakahSupabaseTerkonfigurasi()) {
    const db = bacaPreviewDatabase();
    const departemenId = sesi.departemenId ?? db.departemen[0]?.id;
    if (!departemenId) {
      return { sukses: false, pesan: "Departemen akun tidak ditemukan." };
    }

    const kegiatanId = crypto.randomUUID();
    const dokumenId = crypto.randomUUID();
    const sekarang = new Date().toISOString();

    db.kegiatan.unshift({
      id: kegiatanId,
      departemen_id: departemenId,
      nama: data.nama,
      tema: data.tema,
      jenis: data.jenis,
      kerja_sama: data.kerja_sama,
      mitra_id: data.kerja_sama ? data.mitra_id : null,
      target_peserta: data.target_peserta,
      ketua_pelaksana_id: null,
      periode: data.periode || "2026/2027",
      dibuat_oleh: sesi.anggotaId,
      dibuat_pada: sekarang,
    });

    db.dokumen.unshift({
      id: dokumenId,
      kegiatan_id: kegiatanId,
      tipe: "proposal",
      versi: 0,
      status: "draft",
      tahap: "departemen",
      isi: {
        latar_belakang: "",
        tujuan: [],
        sasaran: "",
      },
      tahap_form_terakhir: 1,
      diperbarui_pada: sekarang,
    });

    // Penandatangan otomatis dari tabel pejabat (Tahap 2)
    let urutan = 1;
    for (const p of db.pejabat) {
      if (p.wajib_default) {
        db.penandatangan.push({
          id: crypto.randomUUID(),
          dokumen_id: dokumenId,
          jabatan: p.jabatan,
          nama: p.nama,
          identitas: p.identitas,
          wajib: true,
          diganti_manual: false,
          urutan: urutan++,
        });
      }
    }

    if (data.kerja_sama && data.mitra_id) {
      const mitra = db.organisasi_mitra.find((m) => m.id === data.mitra_id);
      if (mitra) {
        db.penandatangan.push({
          id: crypto.randomUUID(),
          dokumen_id: dokumenId,
          jabatan: `Ketua ${mitra.nama}`,
          nama: mitra.nama_ketua,
          identitas: mitra.identitas,
          wajib: true,
          diganti_manual: false,
          urutan: urutan++,
        });
      }
    }

    db.riwayat_aktivitas.unshift({
      id: crypto.randomUUID(),
      kegiatan_id: kegiatanId,
      dokumen_id: dokumenId,
      pelaku_id: sesi.anggotaId,
      aksi: "membuat_proker",
      detail: { nama: data.nama },
      waktu: sekarang,
    });

    simpanPreviewDatabase(db);
    return { sukses: true, kegiatanId };
  }

  const supabase = await buatKlienSupabaseServer();
  let departemenId = sesi.departemenId;

  if (!departemenId) {
    const { data: deptPertama } = await supabase
      .from("departemen")
      .select("id")
      .limit(1)
      .maybeSingle();
    departemenId = deptPertama?.id ?? null;
  }

  if (!departemenId) {
    return { sukses: false, pesan: "Departemen belum tersedia di database." };
  }

  const { data: kegBaru, error: errKeg } = await supabase
    .from("kegiatan")
    .insert({
      departemen_id: departemenId,
      nama: data.nama,
      tema: data.tema,
      jenis: data.jenis,
      kerja_sama: data.kerja_sama,
      mitra_id: data.kerja_sama ? data.mitra_id : null,
      target_peserta: data.target_peserta,
      periode: data.periode || "2026/2027",
      dibuat_oleh: sesi.anggotaId,
    })
    .select("id")
    .single();

  if (errKeg || !kegBaru) {
    return { sukses: false, pesan: "Gagal menyimpan proker baru." };
  }

  const { data: dokBaru, error: errDok } = await supabase
    .from("dokumen")
    .insert({
      kegiatan_id: kegBaru.id,
      tipe: "proposal",
      versi: 0,
      status: "draft",
      tahap: "departemen",
      tahap_form_terakhir: 1,
    })
    .select("id")
    .single();

  if (errDok || !dokBaru) {
    return { sukses: false, pesan: "Gagal membuat dokumen proposal awal." };
  }

  const { data: pejabatWajib } = await supabase
    .from("pejabat")
    .select("jabatan, nama, identitas, urutan, wajib_default")
    .eq("wajib_default", true)
    .order("urutan");

  const daftarPenandatangan = (pejabatWajib ?? []).map((p) => ({
    dokumen_id: dokBaru.id,
    jabatan: p.jabatan,
    nama: p.nama,
    identitas: p.identitas,
    wajib: true,
    diganti_manual: false,
    urutan: p.urutan,
  }));

  if (data.kerja_sama && data.mitra_id) {
    const { data: mitra } = await supabase
      .from("organisasi_mitra")
      .select("nama, nama_ketua, identitas")
      .eq("id", data.mitra_id)
      .maybeSingle();

    if (mitra) {
      daftarPenandatangan.push({
        dokumen_id: dokBaru.id,
        jabatan: `Ketua ${mitra.nama}`,
        nama: mitra.nama_ketua,
        identitas: mitra.identitas,
        wajib: true,
        diganti_manual: false,
        urutan: daftarPenandatangan.length + 1,
      });
    }
  }

  if (daftarPenandatangan.length > 0) {
    await supabase.from("penandatangan").insert(daftarPenandatangan);
  }

  await supabase.from("riwayat_aktivitas").insert({
    kegiatan_id: kegBaru.id,
    dokumen_id: dokBaru.id,
    pelaku_id: sesi.anggotaId,
    aksi: "membuat_proker",
    detail: { nama: data.nama },
  });

  return { sukses: true, kegiatanId: kegBaru.id };
}
