# Penerapan v6.2

1. Ganti seluruh file frontend `app.js` dengan versi v6.2. `app.css`, `index.html`, proxy, dan aset tidak berubah.
2. Ganti backend `10_Records.gs`, `11_Operations.gs`, `20_Api.gs`, dan `00_Config.gs` dengan versi v6.2. File backend lain tetap.
3. Jalankan `setupDatabase()` satu kali. Header baru `JadwalPatroli.Hari` dan `KehadiranPatroli.TanggalJadwal` ditambahkan di ujung sheet tanpa menghapus kolom/data lama.
4. Deploy Apps Script sebagai versi baru, lalu pastikan Vercel tetap mengarah ke URL deployment itu.
5. Buat template regu untuk setiap hari yang digunakan. Tanggal Mulai Berlaku harus jatuh pada hari yang dipilih. Satu template aktif per hari; regu berulang otomatis setiap minggu.
6. Jadwal lama tanpa nilai `Hari` tetap tersimpan sebagai arsip dan tidak otomatis menjadi jadwal mingguan. Atur ulang menjadi template mingguan melalui form.

Invoice perizinan dibuat sebagai PDF data langsung dari Apps Script, ditampilkan pada modal setelah simpan, dan dapat diunduh tanpa membuka Google Drive. Untuk melihat ulang invoice dari daftar, gunakan tombol `Lihat / Unduh Invoice`; PDF dibuat ulang dari data tersimpan.
