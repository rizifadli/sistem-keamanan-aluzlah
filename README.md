# Sistem Manajemen Keamanan Pesantren Al-Uzlah — v6

Paket ini melanjutkan v3/v4. Frontend tetap di root repository, API proxy di `api/proxy.js`, dan backend Google Apps Script berada di `apps-script/src/`.

## Perubahan v6
- Jadwal patroli berbentuk regu per tanggal; Super Admin dapat memilih lima anggota awal, menambah/mengurangi anggota, dan mengatur ulang regu.
- Absensi selfie hanya dapat dilakukan oleh akun yang tercantum sebagai anggota regu pada jadwal tersebut; validasi dilakukan kembali di backend.
- Bukti perizinan otomatis dibuat sebagai invoice/ringkasan transaksi PDF, bukan surat naratif; dapat dibuka dan diunduh dari tabel perizinan.
- Audit Log tidak lagi ditampilkan sebagai menu operasional; diganti Evaluasi. Hanya Super Admin dapat menulis, sedangkan visibilitas dapat diarahkan ke seluruh role atau beberapa role sekaligus.
- Login dan dashboard diperhalus dengan latar, hierarki visual, kartu, dan komponen regu yang lebih informatif.

## Riwayat dasar v5
- Super Admin membuat jadwal patroli dengan tanggal, jam, area, dan penugasan petugas (petugas tertentu atau semua petugas).
- Akun Petugas Patroli melihat jadwal yang ditugaskan dan melakukan absensi menggunakan foto selfie.
- Jadwal dan riwayat absensi difilter otomatis menurut tanggal, bulan, dan tahun.
- Foto selfie dikompres di browser sebelum dikirim dan disimpan di Google Drive. File Drive tetap mengikuti hak akses folder/akun Google; tautan tidak dibuat publik.
- Form perizinan tetap menyimpan informasi inti izin dan tujuan jika diisi.
- Form santri memakai pilihan Jenis Kelamin (LAKI-LAKI/PEREMPUAN), Status, dan Alamat.
- Administrasi Digital menjadi editor surat dengan template Surat Perizinan, Surat Pemanggilan, Berita Acara, Surat Keterangan, dan Lainnya.
- Setiap pencatatan/perubahan perizinan membuat invoice PDF otomatis di Google Drive dan menyimpan tautannya pada data perizinan.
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
5. Simpan, lalu jalankan `setupDatabase()` satu kali dari editor Apps Script. Fungsi ini membuat sheet `JadwalPatroli`, `KehadiranPatroli`, dan `Evaluasi`, menambahkan kolom baru yang belum ada, serta menyalin `Catatan` santri lama ke `Alamat` bila alamat masih kosong. Fungsi tidak menghapus data.
6. Jalankan `authorizeDriveAccess()` satu kali dari editor Apps Script dan setujui izin Google Drive.
7. Deploy Apps Script sebagai Web App versi baru (Execute as: Me; akses mengikuti konfigurasi deployment sebelumnya).
8. Pastikan `GAS_WEB_APP_URL` di Vercel menunjuk URL `/exec` deployment terbaru; `PROXY_SECRET` harus tetap sama pada Vercel dan Script Properties.
9. Redeploy Vercel.

**Jangan jalankan `createInitialAdmin()` lagi jika akun pengguna sudah tersedia.**

## Catatan operasional
- Invoice PDF otomatis dibuat ketika data perizinan baru disimpan dan dibuat ulang ketika data perizinan diedit. Jika layanan Drive gagal, data perizinan tetap tersimpan dan aplikasi menampilkan pesan kegagalan PDF agar surat dapat dibuat ulang melalui editor.
- Tautan file Google Drive bersifat privat sesuai izin Drive. Berikan akses folder Drive kepada staf yang memang perlu membuka foto atau PDF; jangan mengaktifkan akses publik tanpa kebijakan pesantren.
- Petugas harus memiliki role `PETUGAS_PATROLI` dan status akun `AKTIF`.
- Super Admin dapat membuat regu harian dengan jumlah anggota fleksibel (rekomendasi awal lima), lalu mengubah komposisi anggota melalui tombol Atur Regu.
- Foto selfie disimpan sebagai bukti absensi; pastikan kebijakan retensi dan akses foto disetujui pengelola pesantren.

## Batas pengujian
Paket telah diperiksa secara statis (sintaks JavaScript dan Apps Script, struktur file, dan jalur asset). Pengujian runtime memerlukan deployment pada akun Apps Script/Vercel dan izin Google Drive milik pengelola. Lakukan uji login tiap role, pembuatan jadwal, absensi selfie, pencatatan izin, dan unduh PDF sebelum dipakai pada data operasional.

## Uji sebelum operasional v6
- Jalankan `setupDatabase()` sekali setelah memperbarui file backend; migrasi menambahkan kolom invoice dan anggota regu serta sheet Evaluasi tanpa menghapus data lama.
- Uji akun Petugas Patroli yang masuk regu dan akun yang tidak masuk regu: hanya anggota terpilih yang boleh absen.
- Uji ubah regu untuk menambah dan mengurangi anggota. Absensi yang sudah tercatat tetap tersimpan sebagai riwayat.
- Uji pembuatan dan unduh invoice dari perizinan baru serta edit perizinan lama (invoice lama akan dibuat saat data diedit/disimpan ulang).
- Uji Evaluasi: Super Admin dapat menulis dan memilih beberapa role; role lain hanya melihat evaluasi yang ditargetkan kepada rolenya.
- Pengujian runtime tetap memerlukan deployment Apps Script/Vercel dan otorisasi Drive pada akun pemilik.


## Revisi v7.0

Lihat `docs/CHANGELOG_V7_0.md` untuk daftar perubahan dashboard dan riwayat perizinan.
