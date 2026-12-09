# Sistem Informasi Manajemen Keamanan Pesantren Al-Uzlah
Full-stack starter v1.0 — Google Apps Script + Google Sheets/Drive + Vercel.

## Fitur yang disediakan
- Login berbasis username/password, sesi bertoken, logout, pergantian password.
- Role: SUPER_ADMIN, ADMIN_KEAMANAN, PETUGAS_PATROLI, PIMPINAN.
- Pembatasan aksi di backend (RBAC), bukan sekadar menyembunyikan menu frontend.
- CRUD data santri, perizinan, pelanggaran, patroli, dokumen.
- Dashboard ringkasan, pencarian dan paginasi dasar di UI, audit log.
- Setup database otomatis membuat sheet dan header yang diperlukan tanpa menghapus data.
- Vercel proxy menyimpan URL Apps Script dan secret di environment server.
- Tema terang/gelap, layout responsif, navigasi modul.
- WhatsApp adapter disiapkan sebagai placeholder nonaktif; tidak mengirim pesan sampai provider dipilih.

## Struktur
- `apps-script/src`: backend Apps Script.
- `api/proxy.js`: Vercel serverless proxy.
- `public`: frontend statis.
- `docs`: arsitektur, API, deployment, keamanan.

## Setup singkat
1. Buat Google Spreadsheet kosong dan salin ID-nya.
2. Buat project Apps Script standalone. Masukkan seluruh file `.gs` dari `apps-script/src` (nama file boleh sama).
3. Di Project Settings > Script Properties, isi:
   - `SPREADSHEET_ID` = ID spreadsheet
   - `PROXY_SECRET` = secret acak panjang (minimal 32 karakter)
   - `APP_TIMEZONE` = `Asia/Jakarta`
   - `DRIVE_ROOT_FOLDER_ID` = ID folder Drive (opsional untuk tahap dokumen)
4. Jalankan `setupDatabase()` satu kali dari editor Apps Script dan setujui izin.
5. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Akses publik hanya boleh melalui proxy Vercel; proxy secret wajib aktif. Simpan URL `/exec`.
6. Deploy frontend ke GitHub/Vercel. Set Environment Variables di Vercel:
   - `GAS_WEB_APP_URL` = URL Web App `/exec`
   - `PROXY_SECRET` = nilai yang sama dengan Script Properties
7. Redeploy Vercel setelah menambah/mengubah Environment Variables.
8. Buat admin awal dengan mengisi Script Properties `INITIAL_ADMIN_USERNAME` dan `INITIAL_ADMIN_PASSWORD`, lalu jalankan `createInitialAdmin()` dari editor Apps Script. Property tersebut dihapus otomatis setelah berhasil.
9. Login dan buat akun untuk setiap role. Ganti password awal segera.

## Admin awal
Untuk mencegah kredensial default tertanam, fungsi `createInitialAdmin()` memakai nilai konfigurasi yang harus Anda isi sementara di Script Properties:
- `INITIAL_ADMIN_USERNAME`
- `INITIAL_ADMIN_PASSWORD`
Jalankan `createInitialAdmin()` dari Apps Script, lalu hapus kedua property tersebut setelah berhasil. Password minimal 12 karakter.

## Catatan penting
- Ini source code implementasi awal yang mencakup alur inti dan CRUD. Sebelum digunakan untuk data santri sungguhan, lakukan uji penerimaan, uji keamanan, backup, dan review hak akses.
- Apps Script/Sheets cocok untuk skala operasional kecil-menengah; untuk beban tinggi, banyak pengguna serentak, atau data sangat sensitif, pertimbangkan database server khusus.
- Password memakai iterated HMAC-SHA256 dengan pepper di Script Properties. Apps Script tidak menyediakan bcrypt/Argon2 native; untuk keamanan lebih tinggi gunakan backend dengan Argon2id/bcrypt.
- Jangan simpan foto/dokumen Base64 besar di Sheets. Upload file melalui alur Drive yang dibatasi akses; modul dokumen saat ini menyimpan metadata/link.
- WhatsApp CRM belum diaktifkan karena provider belum dipilih.

## Catatan struktur frontend
File frontend utama berada langsung di root repository: `index.html`, `app.js`, dan `app.css`. Struktur ini diselaraskan dengan repository GitHub pengguna agar URL asset tidak lagi meminta `/assets/js/app.js` atau `/assets/css/app.css`. Folder `api/` tetap berisi proxy Vercel; folder `apps-script/` berisi backend Apps Script.
