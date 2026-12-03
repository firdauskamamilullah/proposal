# HIMTEKBI Workspace (Fase 1 · Modul Departemen)

Aplikasi web untuk menyusun, mengajukan, melacak, dan merevisi proposal kegiatan HIMTEKBI tanpa dokumen Word atau Excel manual. Dibangun mengikuti dokumen kebutuhan produk di [docs/PRD.md](docs/PRD.md) dan aturan di [AGENTS.md](AGENTS.md).

## Fitur Fase 1 yang Tersedia
- **Autentikasi & Perlindungan Rute** (`/login`, `/lupa-password`): terhubung ke Supabase Auth, dengan *mode pratinjau lokal* otomatis bila `.env.local` belum diisi.
- **Dashboard Departemen** (`/dashboard`): ringkasan 4 kartu status (kartu **Perlu Revisi** menonjol dengan jumlah komentar belum selesai), pencarian, penyaring status, dan tombol **Buat Proker**.
- **Wizard Proposal 10 Tahap** (`/proker/[id]/wizard`):
  1. Informasi Kegiatan (departemen pengusul otomatis & terkunci, kerja sama + mitra).
  2. Persetujuan & Tanda Tangan (Ketua Pelaksana dari database, pejabat otomatis, Dekan opsional, edit manual).
  3. Latar Belakang (editor teks + hitung kata), daftar Tujuan, Sasaran, dan perkiraan peserta.
  4. Waktu & Tempat Pelaksanaan (hari tampil otomatis dalam Bahasa Indonesia).
  5. Susunan Kepanitiaan (Bagian A *Pimpinan & Steering* terkunci khusus BPH; Bagian B pilih anggota atau tambah manual non-anggota, peringatan duplikat, urutan baku).
  6. RAB Otomatis (`Rp. 200.000`, tanpa kolom total tersimpan) + **Unduh `.xlsx`** dengan rumus Excel aktif.
  7. Susunan Acara (templat persiapan, peringatan tanggal melewati hari H, rundown hari H, dan **Linimasa Otomatis**).
  8. Lampiran (Linimasa otomatis, CV Pemateri, Flyer, Banner, Sertifikat — JPG/PNG/PDF maks. 5 MB).
  9. Review (pratinjau dokumen lengkap siap **Cetak / Simpan PDF** + daftar periksa + tombol kembali edit).
  10. Submit ke BPH (memblokir bila bagian inti kosong, membuat snapshot versi permanen `v1`, `v2`, dst., dan mengunci form).
- **Pelacakan Status, Komentar, Notifikasi, & Riwayat** (`/proker/[id]`): stepper 7 tahap, riwayat versi, balas & tandai komentar diperbaiki, lonceng notifikasi, dan riwayat aktivitas permanen.
- **Panel Simulasi Dev** (`/dev/simulasi`): aktif hanya di lingkungan non-produksi untuk meniru BPH meminta revisi atau menyetujui proposal.

---

## Cara Menjalankan di Komputer (Mode Pratinjau Lokal)
1. Pasang paket:
   ```bash
   npm install
   ```
2. Jalankan server lokal:
   ```bash
   npm run dev
   ```
3. Buka **http://localhost:3000** lalu pilih salah satu akun contoh di halaman masuk (misalnya *Koordinator Ristek* atau *Koordinator PSDM*).

---

## Cara Menghubungkan ke Supabase & Deploy ke Vercel

### 1. Menyiapkan Database Supabase
1. Buat proyek baru di [Supabase](https://supabase.com).
2. Buka menu **SQL Editor** di dashboard Supabase, lalu jalankan isi berkas berikut secara berurutan:
   - `supabase/migrations/0001_skema_awal.sql`
   - `supabase/migrations/0002_kebijakan_rls.sql`
   - `supabase/migrations/0003_storage_lampiran.sql`
   - `supabase/seed.sql` *(ganti nama pejabat contoh dengan nama pejabat nyata)*
3. Untuk setiap akun pengguna (koordinator departemen, BPH, admin), buat akun di **Authentication → Users** lalu tautkan `id` user tersebut ke kolom `auth_user_id` di tabel `public.anggota`.
4. Salin `.env.example` menjadi `.env.local` dan isi `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, dan `SUPABASE_SERVICE_ROLE_KEY`.

### 2. Deploy ke Vercel dari GitHub
1. Pastikan perubahan lokal sudah di-*commit* dan di-*push* ke repositori GitHub Anda.
2. Masuk ke [Vercel](https://vercel.com) → **Add New Project** → pilih repositori GitHub HIMTEKBI.
3. Di menu **Environment Variables** Vercel, masukkan seluruh variabel dari `.env.example` (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_APP_URL` dengan URL Vercel Anda, serta `TZ=Asia/Jakarta`).
4. Klik **Deploy**. Pada lingkungan produksi (`Vercel`), `/dev/simulasi` dan mode pratinjau lokal otomatis nonaktif.

---

## Perintah Pengujian & Pemeriksaan Kualitas
- `npm run typecheck` — memeriksa tipe TypeScript ketat.
- `npm run lint` — memeriksa aturan ESLint & React.
- `npm test` — menjalankan seluruh tes unit & penerimaan (`vitest`).
- `npm run build` — memastikan build produksi Next.js berhasil.
