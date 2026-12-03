# AGENTS.md: HIMTEKBI Workspace

Baca @docs/PRD.md sebelum mengerjakan apa pun. PRD adalah sumber kebenaran.

## Aturan kerja
1. Kerjakan satu milestone per tugas (lihat Lampiran C di PRD). Jangan loncat.
2. Mulai dengan rencana implementasi singkat, lalu tunggu persetujuan pemilik produk sebelum menulis kode.
3. Jangan menambah fitur di luar PRD. Jika perlu, usulkan dulu.
4. Jika PRD ambigu atau bertentangan, tanyakan. Jangan menebak.
5. Pemilik produk bukan programmer. Jelaskan setiap perintah terminal sebelum menjalankannya dan jelaskan hasilnya dengan bahasa sederhana.
6. Jangan menghapus data, berkas, atau tabel tanpa izin.

## Kode
- TypeScript ketat. Next.js App Router. Tailwind dan shadcn/ui. Supabase.
- Nama tabel dan kolom persis seperti Bagian 9 PRD. Perubahan skema hanya lewat berkas migrasi di supabase/migrations.
- Uang adalah bilangan bulat rupiah (bigint). Total tidak disimpan, selalu dihitung.
- Semua teks antarmuka Bahasa Indonesia. Zona waktu Asia/Jakarta.
- Validasi dengan zod di klien dan server. RLS wajib di setiap tabel.
- Jangan commit rahasia. Gunakan .env.local dan sediakan .env.example.
- Token desain hanya di src/styles/tokens.css. Jangan menulis warna langsung di komponen.

## Selesai berarti
- Lint, typecheck, dan tes lulus.
- Ringkasan: apa yang berubah, cara mencobanya di browser, apa yang belum selesai.
- Commit kecil dengan pesan jelas.
