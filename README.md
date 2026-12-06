# Ruang Dengar (nama sementara)

Platform peer-support kesehatan mental untuk tugas Web Programming. Pengguna dipasangkan dengan
listener terverifikasi, yang seumuran didahulukan. Kalau kasusnya berat, listener mengoper ke psikolog.
Isi dan alurnya mengikuti proposal tim (dokumen "WebProg - Background").

**Status:** kerangka. Yang sudah jalan: database, login/registrasi dengan tanggal lahir dan role,
aturan matching, booking "Bicara sekarang" / jadwal, daftar sesi, hak akses, dan akun demo.
Sisanya dibagi per modul di bawah. Setiap halaman yang belum dibuat menampilkan daftar TODO-nya.

## Setup (Windows + XAMPP)

Butuh PHP 8.2+, Composer, Node.js. Database: SQLite, jadi tidak perlu MySQL.

```bash
git clone https://github.com/KAELGOGO/ruang-dengar.git
cd ruang-dengar
composer install
copy .env.example .env
php artisan key:generate
type nul > database\database.sqlite
php artisan migrate --seed
npm install
npm run build
php artisan serve
```

Buka http://localhost:8000. Di `.env`, ubah `APP_NAME=Laravel` menjadi `APP_NAME="Ruang Dengar"`.

- Reset database + data demo: `php artisan migrate:fresh --seed`
- Jalankan tes: `php artisan test` (wajib hijau sebelum push)
- Saat ngoding tampilan: `npm run dev` di terminal kedua, supaya CSS/JS langsung ter-update

### Akun demo (hanya lokal)

Password semua akun demo: `password`.

| Email | Peran |
|---|---|
| admin@ruangdengar.test | Admin |
| remaja@ruangdengar.test | Pengguna 15 tahun (hanya bisa dapat psikolog) |
| muda@ruangdengar.test | Pengguna 20 tahun |
| dewasa@ruangdengar.test | Pengguna 30 tahun |
| relawan@ruangdengar.test | Listener relawan, 20 tahun, terverifikasi |
| mahasiswa@ruangdengar.test | Listener mahasiswa psikologi, 22 tahun, terverifikasi |
| psikolog@ruangdengar.test | Psikolog, terverifikasi, bisa membuka antrean eskalasi |
| psikolog2@ruangdengar.test | Psikolog kedua (Modul4Seeder), supaya "Oper ke psikolog" langsung dapat pasangan |
| pending@ruangdengar.test | Listener yang belum diverifikasi admin |

Setiap listener terverifikasi punya satu slot yang sedang berjalan (untuk demo "Bicara sekarang")
dan slot jam 19.00 untuk 3 hari ke depan.

## Keputusan desain (dan alasannya, untuk laporan)

1. **Aturan matching** (`app/Services/ListenerMatcher.php`, dites di `tests/Feature/MatchingTest.php`):
   - Hanya listener yang sudah di-approve admin.
   - Listener minimal 18 tahun, jadi remaja 13–17 tahun hanya dilayani psikolog, supaya anak
     tidak ditangani sesama anak muda.
   - Pengguna 18+ dipasangkan menurut urutan prioritas: relawan/mahasiswa psikologi dari
     kelompok umur yang sama, lalu relawan/mahasiswa dari kelompok umur lain, dan psikolog
     paling akhir. Ini bentuk "age-tiered matching" di proposal: umur menentukan urutan, bukan
     syarat, jadi pengguna yang lebih tua tidak gagal dapat listener hanya karena relawan
     kebanyakan masih muda. Psikolog disisakan untuk remaja dan kasus yang dioper listener.
   - Dalam urutan yang sama, dipilih listener dengan sesi paling sedikit.
2. **Kelompok umur dihitung dari tanggal lahir** (`app/Support/AgeTier.php`), tidak disimpan di
   database. Akibatnya tier tidak bisa basi saat pengguna berulang tahun, dan tidak bisa diubah
   pengguna. Batasan: tanggal lahir diisi sendiri; verifikasi KTP adalah *future work*.
3. **Tabel `counseling_sessions`**, bukan `sessions`, karena `sessions` sudah dipakai Laravel untuk login.
4. **Satu slot tidak bisa dibooking dua kali:** ada unique index di `availability_slot_id` dan
   transaksi database. Membatalkan sesi mengosongkan slot lagi.
5. **Isi chat dienkripsi** (cast `encrypted` di model `Message`). Penanda kata kunci krisis
   (`flagged`) harus diisi **sebelum** pesan disimpan, karena teks terenkripsi tidak bisa dicari.
6. **Admin tidak bisa membaca chat.** Metrik cukup menghitung angka. Yang boleh membaca chat
   hanya kedua peserta dan psikolog yang menangani eskalasinya (`app/Policies/CounselingSessionPolicy.php`).
7. **3 level listener:** relawan, mahasiswa psikologi, psikolog. Ini mengikuti bagian Novelty;
   flowchart hanya menyebut 2 gelar, dan 3 level sudah mencakup keduanya.
8. **"Bicara sekarang" selain booking jadwal**, karena Background proposal menekankan akses tanpa janji temu.
9. **Chat memakai polling** (JavaScript `fetch` tiap 2–3 detik), bukan WebSocket. Tidak perlu
   server tambahan, jadi aman saat demo.
10. **Kontak krisis** ada di `config/krisis.php` dan halaman `/bantuan-darurat`. Isinya Healing119
    Kemenkes (119 ext 8), dicek 19 Nov 2026. Cek ulang sebelum presentasi.

## Pembagian modul

Detail tugas, file milik tiap modul, jadwal, dan skenario demo: **[docs/PEMBAGIAN-TUGAS.md](docs/PEMBAGIAN-TUGAS.md)**.
Setiap modul punya controller dengan komentar `TODO (Module N)`. Cari dengan `TODO (Module 1)` dan seterusnya.

| Modul | Isi | File utama |
|---|---|---|
| 1. Auth & verifikasi listener | Profil listener, upload sertifikat (disk private), admin approve/reject + pilih gelar | `Listener/ProfileController`, `Admin/VerificationController` |
| 2. Booking & jadwal | Slot ketersediaan listener (tambah/hapus, tolak yang bentrok), rapikan halaman sesi | `Listener/SlotController`, `SessionController`, `BookingController` (sudah jalan) |
| 3. Chat | Halaman chat + polling, simpan pesan + penanda kata kunci, akhiri sesi, panel kontak krisis | `ChatController`, `partials/kontak-krisis.blade.php` |
| 4. Eskalasi, rating, metrik | Tombol eskalasi listener, antrean psikolog, form rating, dashboard metrik admin | `EscalationController`, `RatingController`, `Admin/MetricsController` |

## Aturan kerja Git

- Jangan kerja langsung di `main`. Buat branch per modul, misalnya `modul-3-chat`, lalu buka Pull Request.
- Jangan pernah commit `.env` (sudah di-.gitignore).
- **Jangan mengubah migration yang sudah ada di `main`.** Kalau butuh kolom baru, buat migration baru
  (`php artisan make:migration add_xxx_to_yyy_table`), supaya database teman lain tidak rusak.
- Jalankan `php artisan test` sebelum push.

## Deploy (Vercel + Supabase)

Aplikasi jalan sebagai container di Vercel (`Dockerfile`, `Caddyfile`, `vercel.json`, diadaptasi dari
[panduan Laravel resmi Vercel](https://vercel.com/kb/guide/laravel-php-with-docker)). Disk container Vercel tidak
permanen, jadi database pindah ke Postgres Supabase dan sertifikat listener ke bucket private Supabase Storage (lewat API S3).
Lokal dan tes tetap memakai SQLite dan disk `local`.

### 1. Supabase

- Buat proyek di region **Southeast Asia (Singapore)**. Password database cukup huruf dan angka (tombol Generate),
  karena karakter seperti `@ # / ?` merusak `DB_URL`.
- Connection string: tombol **Connect** → **Session pooler** (port 5432, IPv4). Jangan pakai *transaction pooler*
  (port 6543), karena tidak mendukung prepared statement yang dipakai Laravel.
- Storage: buat bucket **private**, misalnya `credentials`. Lalu Storage → S3: catat endpoint dan region, buat access key.
- Migration `enable_row_level_security` menyalakan RLS di semua tabel, supaya Data API Supabase (anon key) tidak bisa
  membaca data. Laravel tetap bisa, karena konek sebagai pemilik tabel. **Tabel baru di migration berikutnya harus
  ikut dinyalakan RLS-nya.** `tests/Feature/SupabaseRlsTest.php` menangkap yang lupa kalau tes dijalankan di Postgres.

### 2. Vercel

Import repo di Vercel (Add New → Project). Isi Settings → Environment Variables:

| Variabel | Isi |
|---|---|
| `APP_KEY` | Hasil `php artisan key:generate --show --no-ansi`, dibuat sekali. **Jangan diganti**: isi chat dienkripsi dengan key ini. |
| `APP_NAME` | `Ruang Dengar` |
| `APP_URL` | `https://<nama-proyek>.vercel.app` |
| `SESSION_SECURE_COOKIE` | `true` |
| `DB_CONNECTION` | `pgsql` |
| `DB_URL` | Connection string session pooler, ditambah `?sslmode=require` di ujungnya |
| `FILESYSTEM_DISK` | `s3` |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Access key Storage S3 |
| `AWS_DEFAULT_REGION` | Region proyek Supabase, misalnya `ap-southeast-1` |
| `AWS_BUCKET` | Nama bucket, misalnya `credentials` |
| `AWS_ENDPOINT` | `https://<project-ref>.storage.supabase.co/storage/v1/s3` |
| `AWS_USE_PATH_STYLE_ENDPOINT` | `true` |

`APP_ENV=production`, `APP_DEBUG=false`, dan `LOG_CHANNEL=stderr` sudah diset di `Dockerfile`. Session dan cache
memakai database (default). Set juga Settings → Functions → Function Regions ke **Singapore (sin1)**, supaya dekat dengan
Supabase (default Vercel: Washington, iad1).
Setelah mengubah variabel, lakukan **Redeploy**.

### 3. Isi database (dari laptop)

Container tidak menjalankan migration saat start, dan seeder demo butuh Faker yang tidak ikut di image. Jadi migration
dan seed dijalankan dari laptop ke Supabase (PowerShell, di folder proyek):

```powershell
function Read-Secret($label) { [Net.NetworkCredential]::new('', (Read-Host $label -AsSecureString)).Password }
$env:APP_ENV = "production"; $env:DB_CONNECTION = "pgsql"
$env:DB_URL = Read-Secret "DB_URL"
$env:APP_KEY = Read-Secret "APP_KEY (sama persis dengan di Vercel)"
$env:DEMO_PASSWORD = Read-Secret "DEMO_PASSWORD"
php -d extension=pdo_pgsql artisan migrate:fresh --seed --force
```

- **`APP_KEY` harus sama dengan di Vercel**, karena seeder membuat pesan chat terenkripsi. Kalau beda, chat demo gagal dibuka.
- `DEMO_PASSWORD` wajib di produksi, karena password demo di README bisa dibaca siapa pun.
- `migrate:fresh` menghapus semua data di Supabase. Kalau hanya ada migration baru, pakai `migrate --force`.
- Slot "sedang berjalan" di seeder hanya berlaku 3 jam, jadi jalankan tepat sebelum presentasi.
- Tutup terminal itu setelah selesai, supaya variabel produksi tidak terpakai saat ngoding.

### 4. Cek setelah deploy

Buka `/` dan `/login`, login dengan akun demo (password = `DEMO_PASSWORD`), lalu buka satu chat. Upload satu sertifikat
dari `pending@ruangdengar.test`, lalu unduh dari akun admin. Ini membuktikan koneksi ke Supabase Storage.

### Batasan

- Vercel menolak request di atas 4,5 MB, jadi sertifikat 4,5–5 MB gagal diunggah di server walaupun aplikasi mengizinkan 5 MB.
- Proyek Supabase gratis di-pause kalau tidak dipakai sekitar seminggu. Buka dashboard dan Restore sebelum presentasi.
- Container tidur setelah 5 menit tanpa trafik, jadi request pertama sesudahnya lebih lambat.
- "Lupa password" butuh pengaturan `MAIL_*`. Tanpa itu, link reset hanya tertulis di log.
