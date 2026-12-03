-- HIMTEKBI Workspace — Migrasi 0002: Kebijakan Row Level Security (Bagian 10 PRD)
-- RLS wajib aktif di semua 16 tabel. Tidak ada tabel tanpa kebijakan.

-- ============================================================================
-- 1. FUNGSI BANTU IDENTITAS & HAK AKSES
-- ============================================================================

create or replace function public.anggota_saya_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id
  from public.anggota
  where auth_user_id = auth.uid()
    and aktif = true
  limit 1;
$$;

create or replace function public.peran_saya()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select peran
  from public.anggota
  where auth_user_id = auth.uid()
    and aktif = true
  limit 1;
$$;

create or replace function public.departemen_saya_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select departemen_id
  from public.anggota
  where auth_user_id = auth.uid()
    and aktif = true
  limit 1;
$$;

create or replace function public.kegiatan_boleh_dilihat(p_kegiatan_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.kegiatan k
    where k.id = p_kegiatan_id
      and (
        public.peran_saya() in ('bph', 'admin')
        or (
          public.peran_saya() = 'koordinator_departemen'
          and k.departemen_id = public.departemen_saya_id()
        )
        or (
          public.peran_saya() in ('bem', 'dpm', 'kemahasiswaan')
          and exists (
            select 1
            from public.dokumen d
            where d.kegiatan_id = k.id
              and d.tahap = public.peran_saya()
          )
        )
      )
  );
$$;

create or replace function public.kegiatan_boleh_diedit(p_kegiatan_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.kegiatan k
    where k.id = p_kegiatan_id
      and (
        public.peran_saya() = 'bph'
        or (
          public.peran_saya() = 'koordinator_departemen'
          and k.departemen_id = public.departemen_saya_id()
          and (
            not exists (select 1 from public.dokumen d where d.kegiatan_id = k.id)
            or exists (
              select 1
              from public.dokumen d
              where d.kegiatan_id = k.id
                and d.status in ('draft', 'revisi')
            )
          )
        )
      )
  );
$$;

create or replace function public.dokumen_boleh_dilihat(p_dokumen_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.dokumen d
    join public.kegiatan k on k.id = d.kegiatan_id
    where d.id = p_dokumen_id
      and (
        public.peran_saya() in ('bph', 'admin')
        or (
          public.peran_saya() = 'koordinator_departemen'
          and k.departemen_id = public.departemen_saya_id()
        )
        or (
          public.peran_saya() in ('bem', 'dpm', 'kemahasiswaan')
          and d.tahap = public.peran_saya()
        )
      )
  );
$$;

create or replace function public.dokumen_boleh_diedit(p_dokumen_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.dokumen d
    join public.kegiatan k on k.id = d.kegiatan_id
    where d.id = p_dokumen_id
      and (
        public.peran_saya() = 'bph'
        or (
          public.peran_saya() = 'koordinator_departemen'
          and k.departemen_id = public.departemen_saya_id()
          and d.status in ('draft', 'revisi')
        )
      )
  );
$$;

-- Menjaga transisi status dokumen untuk koordinator_departemen (Bagian 10)
create or replace function public.validasi_transisi_dokumen()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.peran_saya() = 'koordinator_departemen' then
    if old.status not in ('draft', 'revisi') then
      raise exception 'Dokumen berstatus % tidak dapat diubah oleh koordinator departemen', old.status;
    end if;
    if new.status <> old.status and new.status <> 'diajukan' then
      raise exception 'Koordinator departemen hanya dapat mengubah status dari draft/revisi menjadi diajukan';
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_validasi_transisi_dokumen
before update on public.dokumen
for each row
execute function public.validasi_transisi_dokumen();

-- ============================================================================
-- 2. AKTIFKAN RLS DI SEMUA TABEL
-- ============================================================================

alter table public.departemen enable row level security;
alter table public.anggota enable row level security;
alter table public.pejabat enable row level security;
alter table public.organisasi_mitra enable row level security;
alter table public.kegiatan enable row level security;
alter table public.dokumen enable row level security;
alter table public.dokumen_versi enable row level security;
alter table public.penandatangan enable row level security;
alter table public.panitia enable row level security;
alter table public.jadwal enable row level security;
alter table public.rabitem enable row level security;
alter table public.lampiran enable row level security;
alter table public.komentar enable row level security;
alter table public.persetujuan enable row level security;
alter table public.riwayat_aktivitas enable row level security;
alter table public.notifikasi enable row level security;

-- ============================================================================
-- 3. KEBIJAKAN TABEL MASTER
-- ============================================================================

-- departemen
create policy "departemen_select_terautentikasi"
  on public.departemen for select
  to authenticated
  using (public.anggota_saya_id() is not null);

create policy "departemen_kelola_admin"
  on public.departemen for all
  to authenticated
  using (public.peran_saya() = 'admin')
  with check (public.peran_saya() = 'admin');

-- anggota
create policy "anggota_select_terautentikasi"
  on public.anggota for select
  to authenticated
  using (public.anggota_saya_id() is not null);

create policy "anggota_kelola_admin"
  on public.anggota for all
  to authenticated
  using (public.peran_saya() = 'admin')
  with check (public.peran_saya() = 'admin');

-- pejabat
create policy "pejabat_select_terautentikasi"
  on public.pejabat for select
  to authenticated
  using (public.anggota_saya_id() is not null);

create policy "pejabat_kelola_admin"
  on public.pejabat for all
  to authenticated
  using (public.peran_saya() = 'admin')
  with check (public.peran_saya() = 'admin');

-- organisasi_mitra
create policy "mitra_select_terautentikasi"
  on public.organisasi_mitra for select
  to authenticated
  using (public.anggota_saya_id() is not null);

create policy "mitra_kelola_admin"
  on public.organisasi_mitra for all
  to authenticated
  using (public.peran_saya() = 'admin')
  with check (public.peran_saya() = 'admin');

-- ============================================================================
-- 4. KEBIJAKAN TABEL INTI DAN ISI PROPOSAL
-- ============================================================================

-- kegiatan
create policy "kegiatan_select"
  on public.kegiatan for select
  to authenticated
  using (public.kegiatan_boleh_dilihat(id));

create policy "kegiatan_insert"
  on public.kegiatan for insert
  to authenticated
  with check (
    public.peran_saya() = 'bph'
    or (
      public.peran_saya() = 'koordinator_departemen'
      and departemen_id = public.departemen_saya_id()
      and dibuat_oleh = public.anggota_saya_id()
    )
  );

create policy "kegiatan_update"
  on public.kegiatan for update
  to authenticated
  using (public.kegiatan_boleh_diedit(id))
  with check (
    public.peran_saya() = 'bph'
    or (
      public.peran_saya() = 'koordinator_departemen'
      and departemen_id = public.departemen_saya_id()
    )
  );

create policy "kegiatan_delete_draft_belum_diajukan"
  on public.kegiatan for delete
  to authenticated
  using (
    public.peran_saya() = 'bph'
    or (
      public.peran_saya() = 'koordinator_departemen'
      and departemen_id = public.departemen_saya_id()
      and dibuat_oleh = public.anggota_saya_id()
      and not exists (
        select 1
        from public.dokumen d
        where d.kegiatan_id = kegiatan.id
          and (d.status <> 'draft' or d.versi > 0)
      )
    )
  );

-- dokumen
create policy "dokumen_select"
  on public.dokumen for select
  to authenticated
  using (public.dokumen_boleh_dilihat(id));

create policy "dokumen_insert"
  on public.dokumen for insert
  to authenticated
  with check (
    public.peran_saya() = 'bph'
    or (
      public.peran_saya() = 'koordinator_departemen'
      and status = 'draft'
      and tahap = 'departemen'
      and exists (
        select 1
        from public.kegiatan k
        where k.id = kegiatan_id
          and k.departemen_id = public.departemen_saya_id()
      )
    )
  );

create policy "dokumen_update"
  on public.dokumen for update
  to authenticated
  using (public.dokumen_boleh_diedit(id))
  with check (
    public.peran_saya() = 'bph'
    or (
      public.peran_saya() = 'koordinator_departemen'
      and status in ('draft', 'revisi', 'diajukan')
      and exists (
        select 1
        from public.kegiatan k
        where k.id = kegiatan_id
          and k.departemen_id = public.departemen_saya_id()
      )
    )
  );

create policy "dokumen_delete_draft_belum_diajukan"
  on public.dokumen for delete
  to authenticated
  using (
    public.peran_saya() = 'bph'
    or (
      public.peran_saya() = 'koordinator_departemen'
      and status = 'draft'
      and versi = 0
      and not exists (
        select 1 from public.dokumen_versi dv where dv.dokumen_id = dokumen.id
      )
      and exists (
        select 1
        from public.kegiatan k
        where k.id = kegiatan_id
          and k.departemen_id = public.departemen_saya_id()
          and k.dibuat_oleh = public.anggota_saya_id()
      )
    )
  );

-- dokumen_versi (hanya baca & tambah snapshot saat pengajuan; tidak bisa update/delete)
create policy "dokumen_versi_select"
  on public.dokumen_versi for select
  to authenticated
  using (public.dokumen_boleh_dilihat(dokumen_id));

create policy "dokumen_versi_insert"
  on public.dokumen_versi for insert
  to authenticated
  with check (
    public.peran_saya() = 'bph'
    or (
      public.peran_saya() = 'koordinator_departemen'
      and diajukan_oleh = public.anggota_saya_id()
      and exists (
        select 1
        from public.dokumen d
        join public.kegiatan k on k.id = d.kegiatan_id
        where d.id = dokumen_id
          and k.departemen_id = public.departemen_saya_id()
      )
    )
  );

-- penandatangan
create policy "penandatangan_select"
  on public.penandatangan for select
  to authenticated
  using (public.dokumen_boleh_dilihat(dokumen_id));

create policy "penandatangan_insert"
  on public.penandatangan for insert
  to authenticated
  with check (public.dokumen_boleh_diedit(dokumen_id));

create policy "penandatangan_update"
  on public.penandatangan for update
  to authenticated
  using (public.dokumen_boleh_diedit(dokumen_id))
  with check (public.dokumen_boleh_diedit(dokumen_id));

create policy "penandatangan_delete"
  on public.penandatangan for delete
  to authenticated
  using (public.dokumen_boleh_diedit(dokumen_id));

-- panitia (BR-3: pimpinan dan steering terkunci, hanya BPH)
create policy "panitia_select"
  on public.panitia for select
  to authenticated
  using (public.kegiatan_boleh_dilihat(kegiatan_id));

create policy "panitia_insert"
  on public.panitia for insert
  to authenticated
  with check (
    public.peran_saya() = 'bph'
    or (
      public.kegiatan_boleh_diedit(kegiatan_id)
      and kelompok not in ('pimpinan', 'steering')
    )
  );

create policy "panitia_update"
  on public.panitia for update
  to authenticated
  using (
    public.peran_saya() = 'bph'
    or (
      public.kegiatan_boleh_diedit(kegiatan_id)
      and kelompok not in ('pimpinan', 'steering')
    )
  )
  with check (
    public.peran_saya() = 'bph'
    or (
      public.kegiatan_boleh_diedit(kegiatan_id)
      and kelompok not in ('pimpinan', 'steering')
    )
  );

create policy "panitia_delete"
  on public.panitia for delete
  to authenticated
  using (
    public.peran_saya() = 'bph'
    or (
      public.kegiatan_boleh_diedit(kegiatan_id)
      and kelompok not in ('pimpinan', 'steering')
    )
  );

-- jadwal
create policy "jadwal_select"
  on public.jadwal for select
  to authenticated
  using (public.kegiatan_boleh_dilihat(kegiatan_id));

create policy "jadwal_insert"
  on public.jadwal for insert
  to authenticated
  with check (public.kegiatan_boleh_diedit(kegiatan_id));

create policy "jadwal_update"
  on public.jadwal for update
  to authenticated
  using (public.kegiatan_boleh_diedit(kegiatan_id))
  with check (public.kegiatan_boleh_diedit(kegiatan_id));

create policy "jadwal_delete"
  on public.jadwal for delete
  to authenticated
  using (public.kegiatan_boleh_diedit(kegiatan_id));

-- rabitem
create policy "rabitem_select"
  on public.rabitem for select
  to authenticated
  using (public.kegiatan_boleh_dilihat(kegiatan_id));

create policy "rabitem_insert"
  on public.rabitem for insert
  to authenticated
  with check (public.kegiatan_boleh_diedit(kegiatan_id));

create policy "rabitem_update"
  on public.rabitem for update
  to authenticated
  using (public.kegiatan_boleh_diedit(kegiatan_id))
  with check (public.kegiatan_boleh_diedit(kegiatan_id));

create policy "rabitem_delete"
  on public.rabitem for delete
  to authenticated
  using (public.kegiatan_boleh_diedit(kegiatan_id));

-- lampiran
create policy "lampiran_select"
  on public.lampiran for select
  to authenticated
  using (public.kegiatan_boleh_dilihat(kegiatan_id));

create policy "lampiran_insert"
  on public.lampiran for insert
  to authenticated
  with check (public.kegiatan_boleh_diedit(kegiatan_id));

create policy "lampiran_update"
  on public.lampiran for update
  to authenticated
  using (public.kegiatan_boleh_diedit(kegiatan_id))
  with check (public.kegiatan_boleh_diedit(kegiatan_id));

create policy "lampiran_delete"
  on public.lampiran for delete
  to authenticated
  using (public.kegiatan_boleh_diedit(kegiatan_id));

-- ============================================================================
-- 5. KEBIJAKAN TABEL ALUR DAN PENDUKUNG
-- ============================================================================

-- komentar
create policy "komentar_select"
  on public.komentar for select
  to authenticated
  using (public.dokumen_boleh_dilihat(dokumen_id));

create policy "komentar_insert"
  on public.komentar for insert
  to authenticated
  with check (
    public.peran_saya() = 'bph'
    or (
      public.peran_saya() in ('bem', 'dpm', 'kemahasiswaan')
      and public.dokumen_boleh_dilihat(dokumen_id)
      and penulis_id = public.anggota_saya_id()
    )
    or (
      public.peran_saya() = 'koordinator_departemen'
      and induk_id is not null
      and penulis_id = public.anggota_saya_id()
      and public.dokumen_boleh_dilihat(dokumen_id)
    )
  );

create policy "komentar_update"
  on public.komentar for update
  to authenticated
  using (
    public.peran_saya() = 'bph'
    or (
      public.peran_saya() = 'koordinator_departemen'
      and public.dokumen_boleh_dilihat(dokumen_id)
    )
  )
  with check (
    public.peran_saya() = 'bph'
    or (
      public.peran_saya() = 'koordinator_departemen'
      and public.dokumen_boleh_dilihat(dokumen_id)
    )
  );

-- persetujuan
create policy "persetujuan_select"
  on public.persetujuan for select
  to authenticated
  using (public.dokumen_boleh_dilihat(dokumen_id));

create policy "persetujuan_insert"
  on public.persetujuan for insert
  to authenticated
  with check (
    public.peran_saya() in ('bph', 'bem', 'dpm', 'kemahasiswaan')
    and penyetuju_id = public.anggota_saya_id()
    and public.dokumen_boleh_dilihat(dokumen_id)
  );

-- riwayat_aktivitas (permanen: hanya baca & tambah)
create policy "riwayat_select"
  on public.riwayat_aktivitas for select
  to authenticated
  using (public.kegiatan_boleh_dilihat(kegiatan_id));

create policy "riwayat_insert"
  on public.riwayat_aktivitas for insert
  to authenticated
  with check (
    pelaku_id = public.anggota_saya_id()
    and public.kegiatan_boleh_dilihat(kegiatan_id)
  );

-- notifikasi
create policy "notifikasi_select_milik_sendiri"
  on public.notifikasi for select
  to authenticated
  using (penerima_id = public.anggota_saya_id());

create policy "notifikasi_update_dibaca_sendiri"
  on public.notifikasi for update
  to authenticated
  using (penerima_id = public.anggota_saya_id())
  with check (penerima_id = public.anggota_saya_id());

create policy "notifikasi_insert_terautentikasi"
  on public.notifikasi for insert
  to authenticated
  with check (public.anggota_saya_id() is not null);
