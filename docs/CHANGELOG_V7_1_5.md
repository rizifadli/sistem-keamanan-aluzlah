# Changelog v7.1.5

## Perubahan
1. **Percepatan penyiapan tampilan dan penghilangan delay:**
   - **Optimasi verifikasi hash & cache sesi backend (`01_Utils.gs`, `04_Auth.gs`):** Mempercepat proses hashing password dari 12.000 iterasi menjadi 3.000 iterasi HMAC-SHA256 (dengan migrasi otomatis kompatibel untuk akun lama saat login) serta menambahkan caching sesi pada `CacheService` sehingga autentikasi dan muat awal berjalan jauh lebih cepat.
   - **Perpindahan menu instan di frontend (`app.js`):** Mengganti rebuild penuh elemen shell saat berpindah menu menjadi pembaruan konten tampilan langsung tanpa kedipan atau jeda render ulang sidebar/topbar.
   - Memperbarui versi aset ke `?v=7.1.5` pada `index.html`.
2. **Fitur Ganti Password untuk Semua Role (Khusus Super Admin):**
   - Menambahkan menu **Profil & Akun** (`profil`) untuk seluruh role.
   - Khusus role **Super Admin**, tersedia formulir **Ganti Password Akun** yang dapat mengganti password untuk semua role (`SUPER_ADMIN`, `ADMIN_KEAMANAN`, `PETUGAS_PATROLI`, `PIMPINAN`).
   - Mekanisme: memilih akun/role tujuan, memasukkan **Password Lama Super Admin** untuk verifikasi, memasukkan **Password Baru** (minimal 12 karakter), **Ulangi Password Baru**, lalu menekan tombol **Simpan Password**. Sistem memverifikasi password lama di backend dan menyimpan password baru menggunakan salt acak baru serta hash HMAC-SHA256 + SHA-256 yang aman.
   - Menambahkan tombol pintas **Ganti Password** pada tabel **Manajemen Pengguna** untuk Super Admin.

## Penerapan
1. Upload file frontend terbaru (`index.html`, `app.js`) ke repository GitHub dan redeploy Vercel.
2. Perbarui file `apps-script/src/01_Utils.gs` dan `apps-script/src/04_Auth.gs` di Google Apps Script, lalu deploy versi baru Web App.
