# Changelog V6.7 — Penyelarasan Patroli & Percepatan Tanpa Delay

## 1. Penyelarasan Pembuatan Jadwal Patroli & Absensi Petugas Patroli
- **Pembuatan Jadwal Patroli:**
  - Format dan alur disamakan dengan pembuatan jadwal pada `absensi_pengurus_aluzlah`: mendukung pemilihan **Hari Aktif** (Senin–Minggu, multi-hari `1,2,3,4,5,6,7`), **Nama Jadwal**, **Jam Mulai & Jam Selesai** (termasuk jadwal lintas tengah malam seperti `22:00`–`04:30`), **Area Patroli**, dan **Status** (`AKTIF`/`NONAKTIF`).
  - Setiap jadwal aktif berlaku otomatis untuk **seluruh Petugas Patroli aktif** tanpa perlu menugaskan anggota regu satu per satu.
  - Kompatibilitas penuh dengan data lama pada sheet `JadwalPatroli` yang hanya mengisi kolom `Hari` (`SENIN`..`MINGGU`).
- **Absensi Petugas Patroli:**
  - Menampilkan kartu **Jadwal Patroli Hari Ini** dengan tanggal sesi otomatis (termasuk sesi lintas tengah malam).
  - Mendukung pilihan kehadiran **Hadir**, **Izin**, dan **Sakit** dengan bukti **selfie kamera langsung** (serta fallback unggah foto) dan kolom **keterangan opsional**.
  - Validasi backend mencegah absensi ganda untuk jadwal dan tanggal sesi yang sama.

## 2. Percepatan Tanpa Delay (Backend, Proxy, dan Frontend)
- **Backend Google Apps Script (`02_Database.gs`, `20_Api.gs`):**
  - *Request-scoped caching* (`REQUEST_SS_`, `REQUEST_SHEETS_`, `REQUEST_ROWS_`) agar `SpreadsheetApp.openById` dan pembacaan sheet tidak berulang dalam satu *request*.
  - *Cross-request caching* memakai `CacheService.getScriptCache()` dengan versi tabel otomatis (`KEAM_TBL_VER_`) yang di-*invalidate* setiap kali ada operasi `append`, `update`, atau `delete`.
  - Operasi `updateById_` diubah menjadi sekali tulis baris (`setValues`) menggantikan pemanggilan `setValue` per sel.
- **Vercel Proxy (`api/proxy.js`, `vercel.json`):**
  - Memori fungsi proxy ditingkatkan ke `1024 MB` dengan `AbortController` timeout 27 detik dan header `Server-Timing`.
  - Cache header `stale-while-revalidate` pada aset statis `app.js` dan `app.css` serta `<link rel="preload">` di `index.html`.
- **Frontend (`app.js`):**
  - *Stale-while-revalidate* memakai `localStorage` snapshot untuk sesi pengguna, dashboard, jadwal patroli, dan daftar data sehingga tampilan langsung muncul tanpa menunggu jaringan, lalu diperbarui di latar belakang.
  - *In-memory response cache* dan *in-flight request deduplication* mencegah *request* ganda ke `/api/proxy`.

## Penerapan
1. Upload seluruh isi folder `AlUzlah_Manajemen_Keamanan_Revisi_v6_7` ke repository GitHub frontend dan redeploy Vercel.
2. Perbarui seluruh file `.gs` di project Google Apps Script dari `apps-script/src/`.
3. Jalankan `setupDatabase()` satu kali di Apps Script untuk menambahkan kolom `HariAktif` dan `BatasTerlambatMenit` pada sheet `JadwalPatroli` tanpa menghapus data lama.
4. Deploy versi baru Web App Apps Script.
