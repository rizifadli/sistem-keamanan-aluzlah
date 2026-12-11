# Sistem Manajemen Keamanan Pesantren Al-Uzlah — v5

Paket ini melanjutkan v3/v4. Frontend tetap di root repository, API proxy di `api/proxy.js`, dan backend Google Apps Script berada di `apps-script/src/`.

## Perubahan v5
- Super Admin membuat jadwal patroli dengan tanggal, jam, area, dan penugasan petugas (petugas tertentu atau semua petugas).
- Akun Petugas Patroli melihat jadwal yang ditugaskan dan melakukan absensi menggunakan foto selfie.
- Jadwal dan riwayat absensi difilter otomatis menurut tanggal, bulan, dan tahun.
- Foto selfie dikompres di browser sebelum dikirim dan disimpan di Google Drive. File Drive tetap mengikuti hak akses folder/akun Google; tautan tidak dibuat publik.
- Perizinan tidak lagi menampilkan/menggunakan kolom Tujuan pada formulir.
- Form santri memakai pilihan Jenis Kelamin (LAKI-LAKI/PEREMPUAN), Status, dan Alamat.
- Administrasi Digital menjadi editor surat dengan template Surat Perizinan, Surat Pemanggilan, Berita Acara, Surat Keterangan, dan Lainnya.
- Setiap pencatatan/perubahan perizinan mencoba membuat PDF otomatis di Google Drive dan menyimpan tautannya pada data perizinan.
- Hak akses modul diperiksa di backend, bukan hanya disembunyikan di frontend.

## Instalasi frontend
1. Ekstrak ZIP.
2. Upload seluruh isi folder `AlUzlah_Manajemen_Keamanan_FullStack_v5` ke root repository GitHub (replace file yang sama).
3. Pastikan Vercel memakai Root Directory `./`, Framework `Other`.
4. Pertahankan Environment Variables `GAS_WEB_APP_URL` dan `PROXY_SECRET`.
5. Redeploy Vercel.

## Pembaruan backend Apps Script
1. Buka project Apps Script yang terhubung dengan database.
2. Ganti isi file `.gs` lama dengan file yang sesuai di `apps-script/src/` dan tambahkan file baru `11_Operations.gs`.
3. Perbarui manifest `appsscript.json` sesuai paket ini. Manifest menambahkan izin Google Drive untuk penyimpanan selfie dan PDF.
4. Pastikan Script Properties `SPREADSHEET_ID`, `PROXY_SECRET`, `APP_TIMEZONE`, dan `PASSWORD_PEPPER` tetap ada. `DRIVE_ROOT_FOLDER_ID` opsional; bila kosong, file disimpan di My Drive akun pemilik script.
5. Simpan, lalu jalankan `setupDatabase()` satu kali dari editor Apps Script. Fungsi ini membuat sheet `JadwalPatroli` dan `KehadiranPatroli`, menambahkan kolom baru yang belum ada, serta menyalin `Catatan` santri lama ke `Alamat` bila alamat masih kosong. Fungsi tidak menghapus data.
6. Jalankan `authorizeDriveAccess()` satu kali dari editor Apps Script dan setujui izin Google Drive.
7. Deploy Apps Script sebagai Web App versi baru (Execute as: Me; akses mengikuti konfigurasi deployment sebelumnya).
8. Pastikan `GAS_WEB_APP_URL` di Vercel menunjuk URL `/exec` deployment terbaru; `PROXY_SECRET` harus tetap sama pada Vercel dan Script Properties.
9. Redeploy Vercel.

**Jangan jalankan `createInitialAdmin()` lagi jika akun pengguna sudah tersedia.**

## Catatan operasional
- Surat PDF otomatis dibuat ketika data perizinan baru disimpan dan dibuat ulang ketika data perizinan diedit. Jika layanan Drive gagal, data perizinan tetap tersimpan dan aplikasi menampilkan pesan kegagalan PDF agar surat dapat dibuat ulang melalui editor.
- Tautan file Google Drive bersifat privat sesuai izin Drive. Berikan akses folder Drive kepada staf yang memang perlu membuka foto atau PDF; jangan mengaktifkan akses publik tanpa kebijakan pesantren.
- Petugas harus memiliki role `PETUGAS_PATROLI` dan status akun `AKTIF`.
- Super Admin dapat menugaskan satu petugas atau memilih “Semua Petugas Patroli”.
- Foto selfie disimpan sebagai bukti absensi; pastikan kebijakan retensi dan akses foto disetujui pengelola pesantren.

## Batas pengujian
Paket telah diperiksa secara statis (sintaks JavaScript dan Apps Script, struktur file, dan jalur asset). Pengujian runtime memerlukan deployment pada akun Apps Script/Vercel dan izin Google Drive milik pengelola. Lakukan uji login tiap role, pembuatan jadwal, absensi selfie, pencatatan izin, dan unduh PDF sebelum dipakai pada data operasional.
