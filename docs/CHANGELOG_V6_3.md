# Al-Uzlah v6.3 — Overnight Patrol & PDF Preview

## Perubahan
- Jadwal patroli lintas tengah malam sekarang valid. Contoh 22:00 sampai 05:00 diterima.
- Jam mulai dan jam selesai yang sama tetap ditolak agar tidak menghasilkan durasi ambigu.
- Label tombol perizinan menjadi `Lihat / Unduh`.
- Pratinjau PDF menggunakan Blob URL di browser, bukan data URL langsung pada iframe. Ini menghindari pemblokiran konten PDF yang menyebabkan area pratinjau kosong/blocked.
- Tombol `Unduh` mengunduh PDF dari Blob URL yang sama.
- Heading AL-UZLAH di atas kartu login disembunyikan.
- Kartu login diperkecil dan dibuat semi-transparan dengan blur latar.

## Backend
- Ubah `apps-script/src/11_Operations.gs`.
- Tidak ada perubahan skema database atau Script Properties.

## Frontend
- Ubah `app.js` dan `app.css`.
- Tidak ada perubahan kontrak API atau proxy.
