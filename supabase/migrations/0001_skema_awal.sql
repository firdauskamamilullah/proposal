-- HIMTEKBI Workspace — Migrasi 0001: Skema Awal Fase 1 (Bagian 9 PRD)
-- Zona waktu baku: Asia/Jakarta
-- Semua uang disimpan sebagai bilangan bulat rupiah (bigint). Total selalu dihitung, tidak disimpan (BR-4).

create extension if not exists pgcrypto;

-- ============================================================================
-- 1. MASTER
-- ============================================================================

create table public.departemen (
  id uuid primary key default gen_random_uuid(),
  nama text not null unique
);

create table public.anggota (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  departemen_id uuid references public.departemen(id) on delete set null,
  nama text not null,
  nim text,
  email text not null unique,
  no_hp text,
  prodi text,
  peran text not null check (peran in ('koordinator_departemen', 'bph', 'bem', 'dpm', 'kemahasiswaan', 'admin')),
  aktif boolean not null default true
);

create table public.pejabat (
  id uuid primary key default gen_random_uuid(),
  kode text not null unique,
  jabatan text not null,
  nama text not null,
  identitas text not null default '',
  urutan integer not null default 0,
  wajib_default boolean not null default true
);

create table public.organisasi_mitra (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  nama_ketua text not null,
  identitas text not null default ''
);

-- ============================================================================
-- 2. INTI DAN ISI PROPOSAL
-- ============================================================================

create table public.kegiatan (
  id uuid primary key default gen_random_uuid(),
  departemen_id uuid not null references public.departemen(id) on delete restrict,
  nama text not null,
  tema text not null default '',
  jenis text not null check (jenis in (
    'Seminar/Webinar',
    'Pelatihan/Workshop',
    'Kompetisi/Lomba',
    'Pengabdian Masyarakat',
    'Kunjungan/Studi Banding',
    'Sosial',
    'Lainnya'
  )),
  kerja_sama boolean not null default false,
  mitra_id uuid references public.organisasi_mitra(id) on delete set null,
  target_peserta integer not null default 0 check (target_peserta >= 0),
  ketua_pelaksana_id uuid references public.anggota(id) on delete set null,
  periode text not null default '',
  dibuat_oleh uuid not null references public.anggota(id) on delete restrict,
  dibuat_pada timestamptz not null default now()
);

create table public.dokumen (
  id uuid primary key default gen_random_uuid(),
  kegiatan_id uuid not null references public.kegiatan(id) on delete cascade,
  tipe text not null default 'proposal' check (tipe in ('proposal', 'lpj')),
  versi integer not null default 0 check (versi >= 0),
  status text not null default 'draft' check (status in ('draft', 'diajukan', 'revisi', 'disetujui', 'selesai')),
  tahap text not null default 'departemen' check (tahap in ('departemen', 'bph', 'bem', 'dpm', 'kemahasiswaan')),
  isi jsonb not null default '{"latar_belakang": "", "tujuan": [], "sasaran": ""}'::jsonb,
  tahap_form_terakhir integer not null default 1 check (tahap_form_terakhir between 1 and 10),
  diperbarui_pada timestamptz not null default now(),
  unique (kegiatan_id, tipe)
);

create table public.dokumen_versi (
  id uuid primary key default gen_random_uuid(),
  dokumen_id uuid not null references public.dokumen(id) on delete restrict,
  versi integer not null check (versi >= 1),
  snapshot jsonb not null,
  diajukan_oleh uuid not null references public.anggota(id) on delete restrict,
  diajukan_pada timestamptz not null default now(),
  unique (dokumen_id, versi)
);

create table public.penandatangan (
  id uuid primary key default gen_random_uuid(),
  dokumen_id uuid not null references public.dokumen(id) on delete cascade,
  jabatan text not null,
  nama text not null,
  identitas text not null default '',
  wajib boolean not null default true,
  diganti_manual boolean not null default false,
  urutan integer not null default 0
);

create table public.panitia (
  id uuid primary key default gen_random_uuid(),
  kegiatan_id uuid not null references public.kegiatan(id) on delete cascade,
  anggota_id uuid references public.anggota(id) on delete set null,
  nama text not null,
  identitas text not null default '',
  prodi text not null default '',
  kelompok text not null check (kelompok in ('pimpinan', 'steering', 'inti', 'sie')),
  sie text,
  jabatan text not null,
  urutan integer not null default 0,
  dapat_sertifikat boolean not null default true
);

create table public.jadwal (
  id uuid primary key default gen_random_uuid(),
  kegiatan_id uuid not null references public.kegiatan(id) on delete cascade,
  jenis text not null check (jenis in ('persiapan', 'pelaksanaan', 'rundown')),
  tanggal date not null,
  jam_mulai time,
  jam_selesai time,
  tempat text,
  acara text not null default '',
  keterangan text,
  pj_panitia_id uuid references public.panitia(id) on delete set null,
  pj_manual text
);

create table public.rabitem (
  id uuid primary key default gen_random_uuid(),
  kegiatan_id uuid not null references public.kegiatan(id) on delete cascade,
  tipe text not null check (tipe in ('pemasukan', 'pengeluaran')),
  sumber_atau_sie text not null,
  kelompok text,
  keterangan text not null,
  tanggal date,
  jumlah integer not null default 1 check (jumlah >= 0),
  satuan text not null default 'buah',
  harga bigint not null default 0 check (harga >= 0),
  urutan integer not null default 0
);

create table public.lampiran (
  id uuid primary key default gen_random_uuid(),
  kegiatan_id uuid not null references public.kegiatan(id) on delete cascade,
  jenis text not null check (jenis in ('cv_pemateri', 'flyer', 'banner', 'sertifikat')),
  label text not null,
  file_path text not null,
  urutan integer not null default 0
);

-- ============================================================================
-- 3. ALUR DAN PENDUKUNG
-- ============================================================================

create table public.komentar (
  id uuid primary key default gen_random_uuid(),
  dokumen_id uuid not null references public.dokumen(id) on delete cascade,
  versi integer not null check (versi >= 0),
  penulis_id uuid not null references public.anggota(id) on delete restrict,
  bagian text not null,
  isi text not null,
  selesai boolean not null default false,
  induk_id uuid references public.komentar(id) on delete cascade
);

create table public.persetujuan (
  id uuid primary key default gen_random_uuid(),
  dokumen_id uuid not null references public.dokumen(id) on delete cascade,
  versi integer not null check (versi >= 1),
  tahap text not null check (tahap in ('departemen', 'bph', 'bem', 'dpm', 'kemahasiswaan')),
  penyetuju_id uuid not null references public.anggota(id) on delete restrict,
  keputusan text not null check (keputusan in ('disetujui', 'revisi')),
  waktu timestamptz not null default now()
);

create table public.riwayat_aktivitas (
  id uuid primary key default gen_random_uuid(),
  kegiatan_id uuid not null references public.kegiatan(id) on delete cascade,
  dokumen_id uuid references public.dokumen(id) on delete set null,
  pelaku_id uuid not null references public.anggota(id) on delete restrict,
  aksi text not null,
  detail jsonb not null default '{}'::jsonb,
  waktu timestamptz not null default now()
);

create table public.notifikasi (
  id uuid primary key default gen_random_uuid(),
  penerima_id uuid not null references public.anggota(id) on delete cascade,
  kegiatan_id uuid references public.kegiatan(id) on delete cascade,
  jenis text not null check (jenis in ('revisi_diminta', 'dokumen_diajukan', 'disetujui')),
  pesan text not null,
  dibaca boolean not null default false,
  waktu timestamptz not null default now()
);

-- ============================================================================
-- 4. INDEKS DAN TRIGGER PENJAGA INTEGRITAS
-- ============================================================================

create index idx_anggota_departemen on public.anggota(departemen_id);
create index idx_kegiatan_departemen on public.kegiatan(departemen_id);
create index idx_dokumen_kegiatan on public.dokumen(kegiatan_id);
create index idx_dokumen_versi_dokumen on public.dokumen_versi(dokumen_id);
create index idx_penandatangan_dokumen on public.penandatangan(dokumen_id);
create index idx_panitia_kegiatan on public.panitia(kegiatan_id);
create index idx_jadwal_kegiatan on public.jadwal(kegiatan_id);
create index idx_rabitem_kegiatan on public.rabitem(kegiatan_id);
create index idx_lampiran_kegiatan on public.lampiran(kegiatan_id);
create index idx_komentar_dokumen on public.komentar(dokumen_id);
create index idx_riwayat_kegiatan on public.riwayat_aktivitas(kegiatan_id);
create index idx_notifikasi_penerima on public.notifikasi(penerima_id, dibaca);

-- Perbarui stempel waktu dokumen otomatis
create or replace function public.perbarui_stempel_dokumen()
returns trigger
language plpgsql
as $$
begin
  new.diperbarui_pada := now();
  return new;
end;
$$;

create trigger trg_dokumen_diperbarui
before update on public.dokumen
for each row
execute function public.perbarui_stempel_dokumen();

-- BR-5 & PRD 7.6: dokumen_versi dan riwayat_aktivitas tidak boleh diubah atau dihapus
create or replace function public.cegah_ubah_hapus_permanen()
returns trigger
language plpgsql
as $$
begin
  raise exception 'Data pada tabel % bersifat permanen dan tidak boleh diubah atau dihapus', tg_table_name;
end;
$$;

create trigger trg_dokumen_versi_permanen
before update or delete on public.dokumen_versi
for each row
execute function public.cegah_ubah_hapus_permanen();

create trigger trg_riwayat_aktivitas_permanen
before update or delete on public.riwayat_aktivitas
for each row
execute function public.cegah_ubah_hapus_permanen();
