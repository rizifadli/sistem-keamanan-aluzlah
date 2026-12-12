# Al-Uzlah v6.1 — Login & Responsiveness

## Perubahan
- Halaman login diubah menjadi layout dua kolom mengikuti referensi visual: panel editorial terang di kiri dan panel foto pesantren dengan kartu login di kanan.
- Menggunakan aset `pondok-bg.webp` yang sudah ada; tidak menambahkan dependensi gambar eksternal.
- Tampilan disesuaikan untuk desktop, tablet, dan ponsel.
- Animasi dan transisi dekoratif CSS dinonaktifkan agar perpindahan visual terasa langsung.
- Splash awal dibuat statis tanpa progress animation.
- Form login tetap menggunakan endpoint `login` dan penyimpanan token yang sama; tidak ada perubahan kontrak API/backend.

## Catatan performa
Tidak ada jeda buatan (`sleep`/timer tunggu) yang ditambahkan. Waktu login dan pemuatan data tetap bergantung pada koneksi internet, Vercel, Apps Script, dan Google Sheets. Tombol login tetap dinonaktifkan selama permintaan autentikasi berlangsung untuk mencegah pengiriman ganda.

## File berubah
- `app.js`
- `app.css`
- `index.html`

Backend tidak berubah pada rilis ini.
