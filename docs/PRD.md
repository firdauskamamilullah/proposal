# PRD: HIMTEKBI Workspace, Fase 1 (Modul Departemen)
Versi 1.0 · 2 Desember 2026 · Pemilik produk: Ketua HIMTEKBI · Dibaca oleh developer dan AI coding agent

## 1. Ringkasan produk
HIMTEKBI Workspace adalah web untuk mengelola siklus kegiatan himpunan: proposal, persetujuan berantai, pelaksanaan (main event), LPJ, kas, dan kinerja departemen.
Masalah yang diselesaikan: dokumen manual (Word dan Excel), revisi bolak-balik lewat chat, angka RAB salah hitung, nomor surat tercecer, dan arsip hilang saat pergantian pengurus.
Fase 1 hanya membangun sisi Departemen: membuat dan mengajukan proposal ke BPH, memantau status, dan memperbaiki revisi.

## 2. Tujuan dan keberhasilan
- Koordinator departemen menyelesaikan proposal 10 tahap tanpa Word atau Excel, dari HP maupun laptop.
- Semua total RAB dihitung otomatis dan benar.
- Setiap tahap tersimpan otomatis, tidak ada data hilang bila browser tertutup.
- Dokumen yang sudah diajukan tidak bisa berubah diam-diam (snapshot versi).
- Hasil mengikuti format proposal HIMTEKBI (acuan: Proposal Tech to School dan RAB Aplikasi Komputer rev 15 April).
- Keberhasilan Fase 1 diukur dari lulusnya semua kriteria penerimaan di Bagian 13.

## 3. Pengguna dan peran
Peran disimpan di `anggota.peran`:
- `koordinator_departemen`: aktor utama Fase 1.
- `bph` (ketua, wakil 1, wakil 2, sekretaris, bendahara): UI dibangun di Fase 2 dan seterusnya.
- `bem`, `dpm`, `kemahasiswaan`: hanya layar persetujuan, Fase 2 dan seterusnya.
- `admin`: mengelola data master dan akun.
- Peserta kegiatan (publik, tanpa akun): Fase 3.

Akun dibuat oleh admin. Tidak ada pendaftaran publik.

## 4. Ruang lingkup Fase 1
Masuk:
- Login dan logout.
- Dashboard Departemen.
- Wizard proposal 10 tahap dengan autosave.
- Pratinjau dokumen.
- Submit ke BPH.
- Pelacakan status (stepper).
- Membaca komentar revisi, mengedit saat status revisi, lalu mengajukan ulang (versi baru).
- Unduh RAB `.xlsx`.
- Notifikasi dalam aplikasi dan riwayat aktivitas.
- Data master dan data contoh (seed).
- Panel simulasi dev (hanya non-produksi) untuk meniru BPH memberi komentar dan mengubah status.

Tidak masuk (fase lain): UI BPH, BEM, DPM, Kemahasiswaan dan persetujuan berantai (Fase 2); Main Event, pendaftaran peserta, nota, nomor surat dan sertifikat (Fase 3); LPJ (Fase 4); kas, kinerja, direktori kontak (Fase 5); fitur AI; WhatsApp otomatis.

## 5. Teknologi (usulan, boleh diganti atas persetujuan pemilik produk)
- Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui.
- Supabase: Postgres, Auth, Storage, Row Level Security.
- `react-hook-form` dan `zod` untuk form; `date-fns` (locale id); `exceljs` untuk `.xlsx`.
- Pratinjau dokumen: halaman HTML dengan stylesheet cetak (disimpan sebagai PDF lewat browser). Generator PDF sisi server ditunda.
- Hosting: Vercel (frontend) dan Supabase (backend). Migrasi database disimpan di `supabase/migrations`.
- Uang disimpan sebagai bilangan bulat rupiah (`bigint`), bukan desimal. Zona waktu `Asia/Jakarta`.

## 6. Status dokumen dan alur persetujuan
- `dokumen.status`: `draft`, `diajukan`, `revisi`, `disetujui`, `selesai`.
- `dokumen.tahap`: `departemen`, `bph`, `bem`, `dpm`, `kemahasiswaan`.
- Alur penuh (proposal dan LPJ): Departemen, BPH, BEM, DPM, Kemahasiswaan, lalu siap cetak dan tanda tangan basah, lalu arsip.
- Aturan revisi: revisi dari tahap mana pun kembali ke BPH, lalu BPH meneruskan ke Departemen. Setelah diperbaiki, dokumen lanjut dari tahap yang meminta revisi. Jika BPH sendiri yang meminta revisi, komentar langsung ke Departemen.
- Fase 1 mengimplementasikan: `draft`, `diajukan` (tahap `bph`), `revisi`, `diajukan` lagi. Status lain sudah ada di skema tetapi belum punya UI.
- Departemen hanya boleh mengedit saat status `draft` atau `revisi`. Pada status lain dokumen hanya bisa dilihat.
- Setiap pengajuan membuat satu baris `dokumen_versi` (snapshot JSON yang tidak bisa diubah). Nomor versi naik tiap diajukan: v1, v2, dan seterusnya.

## 7. Kebutuhan fungsional
### 7.1 Login dan akses
- Email dan kata sandi (Supabase Auth). Lupa kata sandi lewat email.
- Setelah login, koordinator diarahkan ke Dashboard Departemen.
- Departemen pada akun menentukan data yang terlihat.

### 7.2 Dashboard Departemen
- Daftar proker departemen: nama, jenis, lencana status, tahap, versi, tanggal diperbarui.
- Tombol “Buat Proker”, penyaring status, pencarian nama.
- Kartu ringkasan: jumlah draft, menunggu BPH, perlu revisi, selesai. Kartu “Perlu revisi” menonjol dan menampilkan jumlah komentar yang belum diselesaikan.
- Keadaan kosong: ajakan membuat proker pertama.
- Klik baris berstatus `draft` atau `revisi` membuka wizard di tahap terakhir; status lain membuka halaman detail (baca saja).

### 7.3 Wizard proposal (10 tahap)
Umum: stepper di atas (di HP: “Langkah n dari 10” dan bilah progres), tombol Sebelumnya dan Selanjutnya, autosave (jeda sekitar 2 detik dan saat pindah tahap), indikator “Menyimpan…” atau “Tersimpan”, validasi per tahap, bisa melompat ke tahap yang pernah dibuka, data tetap ada bila keluar lalu kembali.

**Tahap 1, Informasi Kegiatan**
- Nama kegiatan (teks, wajib) dan tema kegiatan (teks, wajib).
- Departemen pengusul: otomatis dari akun, tidak bisa diubah.
- Jenis kegiatan (pilih satu): Seminar/Webinar, Pelatihan/Workshop, Kompetisi/Lomba, Pengabdian Masyarakat, Kunjungan/Studi Banding, Sosial, Lainnya.
- Kegiatan kerja sama (Ya/Tidak). Jika Ya, muncul dropdown organisasi mitra dari `organisasi_mitra`.

**Tahap 2, Persetujuan dan Tanda Tangan**
- Ketua Pelaksana dipilih manual dari database anggota (dropdown dan pencarian ketik).
- Otomatis dari tabel pejabat: Ketua HIMTEKBI, Ketua BEM, Ketua DPM, Kemahasiswaan, Rektor (wajib).
- Jika kerja sama: ketua organisasi mitra ditambahkan otomatis.
- Dekan opsional, dicentang bila diperlukan.
- Setiap nama bisa diganti manual (misalnya “a.n. Wakil Rektor III”) dengan isian nama, jabatan, dan identitas.
- Hasil disimpan sebagai baris `penandatangan`.

**Tahap 3, Latar Belakang, Tujuan, Sasaran**
- Latar belakang: teks panjang dengan editor sederhana (paragraf, tebal, miring) dan penghitung kata.
- Tujuan: daftar poin (tambah, hapus, urutkan).
- Sasaran: teks panjang.
- Perkiraan jumlah peserta: angka.

**Tahap 4, Waktu Pelaksanaan**
- Daftar yang bisa ditambah: tanggal (hari tampil otomatis), jam mulai, jam selesai, tempat.
- Tempat berupa teks bebas: boleh alamat, tautan Zoom, atau tautan pengumpulan.
- Minimal satu baris.

**Tahap 5, Susunan Kepanitiaan**
- Bagian A, Pimpinan dan Steering (Pelindung, Penasihat, Penanggung Jawab, Steering Committee): terkunci untuk Departemen (tampil, tidak bisa diedit). Hanya BPH yang mengisi dan mengedit. Di Fase 1 datanya berasal dari seed atau panel simulasi.
- Bagian B, Panitia pelaksana: Ketua Pelaksana otomatis dari Tahap 2; Sekretaris; Bendahara; sie beserta koordinator dan anggotanya.
- Nama dipilih dari database anggota (pencarian ketik) atau “Tambah manual (non-anggota)” dengan nama, jabatan, dan prodi (misalnya mahasiswa baru).
- Nama, identitas (NIM atau NUPTK), dan prodi disalin ke baris panitia saat dipilih.
- Peringatan (tidak memblokir) bila satu orang tercatat ganda. Koordinator sie tidak wajib ada.
- Urutan baku: Ketua Pelaksana, Steering HIMTEKBI, Steering DPM, Sekretaris, Bendahara, lalu sie berurutan (koordinator sebelum anggota). Disimpan di `panitia.urutan` dan bisa digeser.

**Tahap 6, Rencana Anggaran Biaya (RAB)**
- Pemasukan per sumber dana: HTM Peserta, Dana Kampus, Sponsor, Kas Hima, Dana Mitra, Lainnya. Kolom: keterangan, jumlah, satuan, harga, total otomatis. Baris HTM: jumlah awal diambil dari perkiraan peserta di Tahap 3 dan bisa diubah.
- Pengeluaran per sie: pilih sie, tambah kelompok kegiatan, tambah item (tanggal, keterangan, jumlah, satuan, biaya, total otomatis).
- Rancangan otomatis: total pemasukan, total pengeluaran, sisa dana (pemasukan dikurangi pengeluaran). Jika kerja sama, sisa dana ditulis untuk HIMTEKBI dan nama mitra.
- Total tidak disimpan, dihitung dari jumlah dikali harga.
- Penanda informasi (tidak memblokir) bila sisa dana minus atau plus.
- Tampilan uang: “Rp. 200.000”.
- Unduh `.xlsx` dengan rumus aktif, mengikuti format file acuan RAB.

**Tahap 7, Susunan Acara**
- A, Persiapan (sebelum hari H): tanggal bebas, kegiatan, keterangan. Tombol template: Pengajuan proposal, Rapat progres, Gladi bersih, Evaluasi, Batas pengumpulan LPJ.
- B, Rundown hari H: tanggal (dipilih dari Tahap 4), jam mulai dan selesai, acara, penanggung jawab (dropdown dari panitia, atau ketik manual bila bukan panitia).
- Linimasa (Lampiran 1) dibuat otomatis dari A dan B, diurutkan menurut tanggal.
- Peringatan (tidak memblokir) bila tanggal persiapan melewati hari H, kecuali Evaluasi dan LPJ.

**Tahap 8, Lampiran**
- Lampiran 1 (Linimasa): otomatis.
- Lampiran 2 (CV pemateri): unggah JPG, PNG, atau PDF, satu slot per pemateri dan bisa ditambah.
- Lampiran 3 (draft flyer, banner, sertifikat): slot terpisah per jenis, boleh lebih dari satu berkas.
- Maksimal 5 MB per berkas. Pratinjau gambar. PDF multi halaman tampil semua di dokumen.

**Tahap 9, Review**
- Pratinjau dokumen seperti hasil akhir, urutan: lembar pengesahan, persetujuan kegiatan, latar belakang, tujuan, sasaran, waktu pelaksanaan, susunan panitia, RAB, susunan acara, penutup, lampiran. Steering terkunci tetap tampil.
- Daftar periksa kelengkapan otomatis.
- Tombol “Kembali edit” di tiap bagian.
- Unduh pratinjau (cetak ke PDF) dan RAB `.xlsx`.

**Tahap 10, Submit**
- Tombol “Ajukan ke BPH” dengan dialog konfirmasi.
- Diblokir bila bagian inti belum lengkap (Informasi, Tanda Tangan, RAB, Panitia, Rundown). Lampiran hanya peringatan.
- Setelah submit: status `diajukan` pada tahap `bph`, form terkunci, versi naik, snapshot dibuat, notifikasi untuk BPH, entri riwayat.

### 7.4 Pelacakan status
Stepper: Departemen, BPH, BEM, DPM, Kemahasiswaan, Cetak dan TTD, Arsip. Menunjukkan tahap sekarang. Di bawahnya: riwayat versi dan aktivitas.

### 7.5 Komentar dan revisi
- Departemen melihat komentar yang menempel pada bagian tertentu (tahap, bidang, atau poin).
- Tiap komentar punya status belum atau sudah diperbaiki, dan bisa dibalas.
- Saat status `revisi`, form terbuka kembali dan bagian yang dikomentari ditandai.
- Tombol “Ajukan ulang” membuat versi baru dan mengembalikan dokumen ke tahap yang meminta revisi.
- Penulisan komentar oleh BPH dan lainnya dibangun di Fase 2. Di Fase 1 dipakai panel simulasi.

### 7.6 Notifikasi dan riwayat
- Ikon lonceng dengan jenis: revisi diminta, dokumen diajukan, disetujui.
- Riwayat aktivitas mencatat siapa mengubah, mengajukan, dan berkomentar. Tidak bisa dihapus.

### 7.7 Panel simulasi dev
Halaman `/dev/simulasi` hanya aktif bila lingkungan bukan produksi. Fungsi: menambah komentar sebagai BPH dan mengubah status dokumen menjadi revisi atau disetujui, untuk menguji alur.

## 8. Aturan bisnis
- **BR-1**: Dokumen hanya bisa diedit saat `draft` atau `revisi`.
- **BR-2**: Akun departemen hanya melihat dan mengedit proker departemennya.
- **BR-3**: Pimpinan dan steering hanya diedit BPH.
- **BR-4**: Semua total dihitung, tidak disimpan.
- **BR-5**: Versi yang sudah diajukan tidak pernah diubah (snapshot).
- **BR-6**: Revisi kembali ke BPH dulu (kecuali BPH sendiri yang meminta) dan lanjut dari tahap peminta.
- **BR-7**: Data anggota yang dipilih disalin ke dokumen supaya dokumen tidak berubah bila data anggota diedit.
- **BR-8**: Hanya draft yang belum pernah diajukan boleh dihapus oleh pembuatnya. Selain itu tidak ada hapus.
- **BR-9**: Peringatan finansial bersifat informasi, tidak memblokir.
- **BR-10**: Berkas unggahan: JPG, PNG, PDF, maksimal 5 MB.

## 9. Model data
Nama tabel dan kolom memakai `snake_case` Bahasa Indonesia, mengikuti ERD.

**Master**
- `departemen(id, nama)`
- `anggota(id, auth_user_id, departemen_id, nama, nim, email, no_hp, prodi, peran, aktif)`
- `pejabat(id, kode, jabatan, nama, identitas, urutan, wajib_default)`: Ketua HIMTEKBI, Ketua BEM, Ketua DPM, Kemahasiswaan, Rektor, Dekan; sumber penandatangan otomatis
- `organisasi_mitra(id, nama, nama_ketua, identitas)`

**Inti dan isi proposal**
- `kegiatan(id, departemen_id, nama, tema, jenis, kerja_sama, mitra_id, target_peserta, ketua_pelaksana_id, periode, dibuat_oleh, dibuat_pada)`
- `dokumen(id, kegiatan_id, tipe [proposal atau lpj], versi, status, tahap, isi jsonb [latar_belakang, tujuan, sasaran], tahap_form_terakhir, diperbarui_pada)`
- `dokumen_versi(id, dokumen_id, versi, snapshot jsonb, diajukan_oleh, diajukan_pada)`: tidak bisa diubah atau dihapus
- `penandatangan(id, dokumen_id, jabatan, nama, identitas, wajib, diganti_manual, urutan)`
- `panitia(id, kegiatan_id, anggota_id nullable, nama, identitas, prodi, kelompok [pimpinan, steering, inti, sie], sie, jabatan, urutan, dapat_sertifikat)`
- `jadwal(id, kegiatan_id, jenis [persiapan, pelaksanaan, rundown], tanggal, jam_mulai, jam_selesai, tempat, acara, keterangan, pj_panitia_id nullable, pj_manual)`
- `rabitem(id, kegiatan_id, tipe [pemasukan, pengeluaran], sumber_atau_sie, kelompok, keterangan, tanggal, jumlah, satuan, harga bigint, urutan)`
- `lampiran(id, kegiatan_id, jenis [cv_pemateri, flyer, banner, sertifikat], label, file_path, urutan)`

**Alur dan pendukung**
- `komentar(id, dokumen_id, versi, penulis_id, bagian, isi, selesai, induk_id)`
- `persetujuan(id, dokumen_id, versi, tahap, penyetuju_id, keputusan, waktu)`: skema siap, UI di Fase 2
- `riwayat_aktivitas(id, kegiatan_id, dokumen_id, pelaku_id, aksi, detail jsonb, waktu)`
- `notifikasi(id, penerima_id, kegiatan_id, jenis, pesan, dibaca, waktu)`

Ditunda ke fase lain: `pemateri`, `peserta`, `form_field`, `nota`, `dokumentasi`, `progres_sie`, `nomor`, `sertifikat`, `kas`.
Storage: bucket privat `lampiran`, path `{kegiatan_id}/{jenis}/{uuid}.{ext}`, diakses lewat signed URL.

## 10. Hak akses (RLS)
- `koordinator_departemen`: membaca dan menulis kegiatan departemennya bila status `draft` atau `revisi`; hanya membaca bila status lain; membaca komentar; tidak bisa menulis pimpinan dan steering; tidak bisa mengubah status selain `draft` ke `diajukan` dan `revisi` ke `diajukan`.
- `bph`: membaca dan menulis semua (UI di Fase 2).
- `bem`, `dpm`, `kemahasiswaan`: membaca dokumen pada tahap mereka dan menulis komentar dan persetujuan (UI di Fase 2). Tidak punya akses ke tabel main event.
- `admin`: mengelola data master dan akun.
- RLS aktif di semua tabel. Tidak boleh ada tabel tanpa kebijakan.

## 11. Persyaratan non-fungsional
- Mobile-first, nyaman di layar 375 px, target sentuh minimal 44 px.
- Bahasa Indonesia. Format tanggal “Senin, 5 Oktober 2026”. Rupiah “Rp. 200.000”.
- Autosave tidak mengganggu mengetik. Bila gagal, tampil pesan dan percobaan ulang.
- Validasi `zod` di klien dan server dengan pesan galat yang jelas.
- Keamanan: rahasia di variabel lingkungan, kunci service-role tidak pernah di klien, RLS, unggahan divalidasi tipe dan ukuran.
- Performa: halaman utama termuat kurang dari 3 detik pada koneksi seluler normal.
- Aksesibilitas dasar: label form, kontras cukup, navigasi keyboard.
- Cadangan: ekspor database berkala secara manual di Fase 1.

## 12. Panduan UI/UX
Pemilik produk berlatar desain UI/UX dan akan menyerahkan desain Figma. Sebelum itu:
- Gaya bersih dan netral, banyak ruang putih, satu warna aksen.
- Semua warna, jarak, dan radius ada di satu berkas token (`src/styles/tokens.css`) supaya mudah diganti.
- Komponen memakai shadcn/ui: stepper, kartu, lencana status, dialog konfirmasi, toast.
- Setiap layar punya keadaan kosong, memuat (skeleton), dan galat.
- Wizard di HP: bilah aksi menempel di bawah (Sebelumnya, Selanjutnya, status simpan).
- Mode gelap opsional, bukan prioritas.
- Bila desain Figma sudah tersedia, ikuti desain tersebut, bukan panduan ini.

## 13. Kriteria penerimaan Fase 1
- [ ] Admin bisa membuat akun koordinator. Koordinator bisa login dan hanya melihat proker departemennya.
- [ ] Dashboard menampilkan daftar, ringkasan, penyaring, dan pencarian.
- [ ] Sepuluh tahap berfungsi dengan validasi dan autosave. Data bertahan setelah refresh.
- [ ] Tahap 2: penandatangan otomatis terisi, bisa diganti manual, mitra muncul bila kerja sama.
- [ ] Tahap 5: steering terkunci, panitia dari luar hima bisa ditambah manual.
- [ ] Tahap 6: total benar untuk contoh RAB acuan (pemasukan Rp 1.200.000, pengeluaran Rp 621.000, sisa Rp 579.000). File `.xlsx` terunduh dengan rumus.
- [ ] Tahap 7: linimasa tersusun otomatis dan terurut.
- [ ] Pratinjau menyerupai struktur Proposal Tech to School.
- [ ] Submit diblokir bila bagian inti kosong. Setelah submit, form terkunci dan versi v1 tersimpan.
- [ ] Panel simulasi: komentar muncul di proker, status revisi membuka form, pengajuan ulang membuat v2.
- [ ] Notifikasi dan riwayat aktivitas tercatat.
- [ ] Uji RLS: akun departemen A tidak bisa melihat proker departemen B.
- [ ] Berjalan baik di layar HP 375 px dan laptop.
- [ ] Lint, typecheck, dan tes lulus. Aplikasi terpasang di Vercel.

## 14. Peta fase berikutnya
- **Fase 2**: BPH dan persetujuan berantai (BPH, BEM, DPM, Kemahasiswaan), cetak dan tanda tangan basah, arsip.
- **Fase 3**: Main Event (progres sie, pendaftaran peserta dengan bukti bayar wajib, nota diverifikasi Bendahara, dokumentasi, nomor surat SP dan UND, nomor sertifikat berurutan panitia, pemateri, peserta dan berlanjut terus).
- **Fase 4**: LPJ (terisi otomatis dari Main Event dan bisa diisi manual, alur persetujuan sama dengan proposal).
- **Fase 5**: kas, kinerja departemen, direktori kontak.

## 15. Asumsi dan pertanyaan terbuka
- Teknologi di Bagian 5 adalah usulan.
- Format nomor surat: `001/KODE/HIMTEKBI/XII/2026` (kode SP dan UND), dipakai di Fase 3.
- Domain, email akun, dan hosting belum ditentukan.
- Tabel pejabat perlu diisi data nyata oleh pemilik produk.
- Pemilik produk menaruh berkas acuan (proposal, LPJ, RAB) di `docs/referensi/`.
