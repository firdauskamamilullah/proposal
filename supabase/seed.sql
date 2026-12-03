-- HIMTEKBI Workspace — Data Contoh (Seed) Fase 1
-- Catatan: Ganti nama pejabat di tabel `pejabat` dengan data nyata sebelum produksi (Bagian 15 PRD).

-- 1. Departemen
insert into public.departemen (id, nama) values
  ('10000000-0000-4000-8000-000000000001', 'Riset dan Teknologi (Ristek)'),
  ('10000000-0000-4000-8000-000000000002', 'Pengembangan Sumber Daya Mahasiswa (PSDM)'),
  ('10000000-0000-4000-8000-000000000003', 'Komunikasi dan Informasi (Kominfo)'),
  ('10000000-0000-4000-8000-000000000004', 'Sosial Masyarakat (Sosmas)'),
  ('10000000-0000-4000-8000-000000000005', 'Kewirausahaan')
on conflict (id) do nothing;

-- 2. Pejabat (sumber penandatangan otomatis di Tahap 2)
insert into public.pejabat (id, kode, jabatan, nama, identitas, urutan, wajib_default) values
  ('20000000-0000-4000-8000-000000000001', 'ketua_himtekbi', 'Ketua HIMTEKBI', 'Contoh Ketua HIMTEKBI', 'NIM. 230101001', 2, true),
  ('20000000-0000-4000-8000-000000000002', 'ketua_bem', 'Ketua BEM', 'Contoh Ketua BEM', 'NIM. 220101010', 3, true),
  ('20000000-0000-4000-8000-000000000003', 'ketua_dpm', 'Ketua DPM', 'Contoh Ketua DPM', 'NIM. 220101015', 4, true),
  ('20000000-0000-4000-8000-000000000004', 'kemahasiswaan', 'Kepala Bagian Kemahasiswaan', 'Contoh Kabag Kemahasiswaan, M.Pd.', 'NUPTK. 198501012015041001', 5, true),
  ('20000000-0000-4000-8000-000000000005', 'dekan', 'Dekan Fakultas Teknologi dan Bisnis', 'Contoh Dekan Fakultas, M.Kom.', 'NUPTK. 197805122008011002', 6, false),
  ('20000000-0000-4000-8000-000000000006', 'wakil_rektor', 'Wakil Rektor', 'Contoh Wakil Rektor, M.Si.', 'NUPTK. 197003031999031001', 7, true)
on conflict (kode) do nothing;

-- 3. Organisasi Mitra
insert into public.organisasi_mitra (id, nama, nama_ketua, identitas) values
  ('30000000-0000-4000-8000-000000000001', 'Himpunan Mahasiswa Informatika (HMIF)', 'Raka Pratama', 'NIM. 230202011'),
  ('30000000-0000-4000-8000-000000000002', 'UKM Robotika Kampus', 'Dina Permata', 'NIM. 230303022'),
  ('30000000-0000-4000-8000-000000000003', 'Komunitas Teknologi Nusantara', 'Bagus Setiawan', 'ID. KTN-2026-01')
on conflict (id) do nothing;

-- 4. Anggota contoh (hubungkan auth_user_id ke akun Supabase Auth saat aktivasi)
insert into public.anggota (id, auth_user_id, departemen_id, nama, nim, email, no_hp, prodi, peran, aktif) values
  ('40000000-0000-4000-8000-000000000001', null, null, 'Admin HIMTEKBI', '000000000', 'admin@himtekbi.contoh', '081200000001', 'Teknik Komputer & Bisnis', 'admin', true),
  ('40000000-0000-4000-8000-000000000002', null, null, 'Ketua HIMTEKBI (BPH)', '230101001', 'ketua@himtekbi.contoh', '081200000002', 'Teknik Komputer & Bisnis', 'bph', true),
  ('40000000-0000-4000-8000-000000000003', null, '10000000-0000-4000-8000-000000000001', 'Nadia Kusuma (Koord. Ristek)', '230101021', 'ristek@himtekbi.contoh', '081200000003', 'Teknik Komputer & Bisnis', 'koordinator_departemen', true),
  ('40000000-0000-4000-8000-000000000004', null, '10000000-0000-4000-8000-000000000002', 'Fajar Ramadhan (Koord. PSDM)', '230101022', 'psdm@himtekbi.contoh', '081200000004', 'Teknik Komputer & Bisnis', 'koordinator_departemen', true),
  ('40000000-0000-4000-8000-000000000005', null, '10000000-0000-4000-8000-000000000001', 'Siti Aminah', '240101031', 'siti@himtekbi.contoh', '081200000005', 'Teknik Komputer & Bisnis', 'koordinator_departemen', true),
  ('40000000-0000-4000-8000-000000000006', null, '10000000-0000-4000-8000-000000000001', 'Dimas Prasetyo', '240101032', 'dimas@himtekbi.contoh', '081200000006', 'Teknik Komputer & Bisnis', 'koordinator_departemen', true)
on conflict (id) do nothing;

-- 5. Contoh Proker Awal (Departemen Ristek) untuk referensi tampilan wizard & RAB
insert into public.kegiatan (
  id, departemen_id, nama, tema, jenis, kerja_sama, mitra_id, target_peserta, ketua_pelaksana_id, periode, dibuat_oleh
) values (
  '50000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000001',
  'Tech to School & Aplikasi Komputer',
  'Membangun Literasi Digital Mahasiswa dan Pelajar',
  'Pelatihan/Workshop',
  false,
  null,
  40,
  '40000000-0000-4000-8000-000000000005',
  '2026/2027',
  '40000000-0000-4000-8000-000000000003'
)
on conflict (id) do nothing;

insert into public.dokumen (
  id, kegiatan_id, tipe, versi, status, tahap, isi, tahap_form_terakhir
) values (
  '60000000-0000-4000-8000-000000000001',
  '50000000-0000-4000-8000-000000000001',
  'proposal',
  0,
  'draft',
  'departemen',
  '{
    "latar_belakang": "Perkembangan teknologi menuntut pelajar dan mahasiswa menguasai keterampilan aplikasi komputer secara praktis.",
    "tujuan": [
      "Meningkatkan kemampuan dasar pengoperasian perangkat lunak produktivitas.",
      "Memperkenalkan HIMTEKBI kepada siswa sekolah mitra."
    ],
    "sasaran": "Siswa SMA/SMK mitra dan mahasiswa baru program studi Teknik Komputer & Bisnis."
  }'::jsonb,
  1
)
on conflict (id) do nothing;

-- Bagian A Panitia (Pimpinan & Steering) yang dikelola BPH dan tampil terkunci bagi Departemen (BR-3)
insert into public.panitia (id, kegiatan_id, anggota_id, nama, identitas, prodi, kelompok, sie, jabatan, urutan, dapat_sertifikat) values
  ('70000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', null, 'Contoh Rektor, Ph.D.', 'NUPTK. 197003031999031001', '-', 'pimpinan', null, 'Pelindung', 1, false),
  ('70000000-0000-4000-8000-000000000002', '50000000-0000-4000-8000-000000000001', null, 'Contoh Kabag Kemahasiswaan, M.Pd.', 'NUPTK. 198501012015041001', '-', 'pimpinan', null, 'Penasihat', 2, false),
  ('70000000-0000-4000-8000-000000000003', '50000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000002', 'Ketua HIMTEKBI (BPH)', '230101001', 'Teknik Komputer & Bisnis', 'pimpinan', null, 'Penanggung Jawab', 3, true),
  ('70000000-0000-4000-8000-000000000004', '50000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000002', 'Ketua HIMTEKBI (BPH)', '230101001', 'Teknik Komputer & Bisnis', 'steering', null, 'Steering Committee HIMTEKBI', 4, true),
  ('70000000-0000-4000-8000-000000000005', '50000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000005', 'Siti Aminah', '240101031', 'Teknik Komputer & Bisnis', 'inti', null, 'Ketua Pelaksana', 5, true),
  ('70000000-0000-4000-8000-000000000006', '50000000-0000-4000-8000-000000000001', '40000000-0000-4000-8000-000000000006', 'Dimas Prasetyo', '240101032', 'Teknik Komputer & Bisnis', 'inti', null, 'Sekretaris', 6, true)
on conflict (id) do nothing;

-- Contoh RAB acuan PRD Bagian 13:
-- Pemasukan Rp 1.200.000, Pengeluaran Rp 621.000, Sisa Rp 579.000
insert into public.rabitem (id, kegiatan_id, tipe, sumber_atau_sie, kelompok, keterangan, tanggal, jumlah, satuan, harga, urutan) values
  ('80000000-0000-4000-8000-000000000001', '50000000-0000-4000-8000-000000000001', 'pemasukan', 'HTM Peserta', null, 'Kontribusi peserta pelatihan', null, 40, 'orang', 15000, 1),
  ('80000000-0000-4000-8000-000000000002', '50000000-0000-4000-8000-000000000001', 'pemasukan', 'Kas Hima', null, 'Subsidi kas HIMTEKBI', null, 1, 'paket', 600000, 2),
  ('80000000-0000-4000-8000-000000000003', '50000000-0000-4000-8000-000000000001', 'pengeluaran', 'Sie Konsumsi', 'Konsumsi Hari H', 'Snack peserta & panitia', '2026-10-05', 45, 'kotak', 8000, 1),
  ('80000000-0000-4000-8000-000000000004', '50000000-0000-4000-8000-000000000001', 'pengeluaran', 'Sie Acara', 'Perlengkapan Modul', 'Cetak modul & sertifikat', '2026-10-05', 45, 'paket', 5800, 2)
on conflict (id) do nothing;
